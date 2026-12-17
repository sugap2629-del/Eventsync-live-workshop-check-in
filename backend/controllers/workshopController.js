const crypto = require('crypto');
const Workshop = require('../models/Workshop');
const Mentor = require('../models/Mentor');
const Registration = require('../models/Registration');
const Attendance = require('../models/Attendance');
const { emitEvent } = require('../socket/socketHandler');
const { getDashboardStats } = require('../utils/statsHelper');

const attachWorkshopMetrics = async (workshops) => {
  const ids = workshops.map((w) => w._id);

  const [regCounts, attCounts] = await Promise.all([
    Registration.aggregate([
      { $match: { workshop: { $in: ids } } },
      {
        $group: {
          _id: '$workshop',
          totalRegistrations: { $sum: 1 },
          approvedCount: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
          pendingCount: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        },
      },
    ]),
    Attendance.aggregate([
      { $match: { workshop: { $in: ids }, status: 'present' } },
      {
        $group: {
          _id: '$workshop',
          presentCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const regMap = new Map(regCounts.map((r) => [String(r._id), r]));
  const attMap = new Map(attCounts.map((a) => [String(a._id), a.presentCount]));

  return workshops.map((ws) => {
    const obj = ws.toObject ? ws.toObject() : ws;
    const reg = regMap.get(String(ws._id)) || {
      totalRegistrations: 0,
      approvedCount: 0,
      pendingCount: 0,
    };
    const presentCount = attMap.get(String(ws._id)) || 0;
    return {
      ...obj,
      stats: {
        totalRegistrations: reg.totalRegistrations,
        approvedCount: reg.approvedCount,
        pendingCount: reg.pendingCount,
        presentCount,
        seatsRemaining: Math.max(0, obj.capacity - reg.approvedCount),
      },
    };
  });
};

// @desc    Get all workshops with live seat & attendance stats
// @route   GET /api/workshops
// @access  Public
const getWorkshops = async (req, res, next) => {
  try {
    const { search, category, status } = req.query;
    const query = {};

    if (category && category !== 'all') {
      query.category = category;
    }
    if (status && status !== 'all') {
      query.status = status;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ title: regex }, { description: regex }, { venue: regex }, { category: regex }];
    }

    const workshops = await Workshop.find(query)
      .populate({
        path: 'mentor',
        populate: { path: 'user', select: 'name email department' },
      })
      .sort({ date: 1 });

    const enriched = await attachWorkshopMetrics(workshops);

    res.json({
      success: true,
      count: enriched.length,
      workshops: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single workshop details
// @route   GET /api/workshops/:id
// @access  Public
const getWorkshopById = async (req, res, next) => {
  try {
    const workshop = await Workshop.findById(req.params.id)
      .populate({
        path: 'mentor',
        populate: { path: 'user', select: 'name email department' },
      })
      .populate('createdBy', 'name email');

    if (!workshop) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found.',
      });
    }

    const [enriched] = await attachWorkshopMetrics([workshop]);

    res.json({
      success: true,
      workshop: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new workshop
// @route   POST /api/workshops
// @access  Private (Admin)
const createWorkshop = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      date,
      startTime,
      endTime,
      venue,
      capacity,
      status,
      mentor,
      tags,
      checkInCode,
    } = req.body;

    const generatedCode =
      checkInCode && checkInCode.trim()
        ? checkInCode.trim().toUpperCase()
        : `WS-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const workshop = await Workshop.create({
      title,
      description,
      category,
      date,
      startTime,
      endTime,
      venue,
      capacity: Number(capacity),
      status: status || 'upcoming',
      mentor: mentor || null,
      createdBy: req.user._id,
      checkInCode: generatedCode,
      tags: Array.isArray(tags)
        ? tags
        : typeof tags === 'string' && tags.trim()
          ? tags.split(',').map((t) => t.trim()).filter(Boolean)
          : [],
    });

    if (mentor) {
      await Mentor.findByIdAndUpdate(mentor, {
        $addToSet: { assignedWorkshops: workshop._id },
      });
    }

    const populated = await Workshop.findById(workshop._id).populate({
      path: 'mentor',
      populate: { path: 'user', select: 'name email department' },
    });

    const [enriched] = await attachWorkshopMetrics([populated]);

    const stats = await getDashboardStats();
    emitEvent('workshop:updated', { action: 'created', workshop: enriched });
    emitEvent('dashboard:stats', stats);

    res.status(201).json({
      success: true,
      message: 'Workshop created successfully.',
      workshop: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update workshop
// @route   PUT /api/workshops/:id
// @access  Private (Admin)
const updateWorkshop = async (req, res, next) => {
  try {
    const existing = await Workshop.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found.',
      });
    }

    const previousMentor = existing.mentor ? String(existing.mentor) : null;
    const {
      title,
      description,
      category,
      date,
      startTime,
      endTime,
      venue,
      capacity,
      status,
      mentor,
      tags,
      checkInCode,
    } = req.body;

    if (title !== undefined) existing.title = title;
    if (description !== undefined) existing.description = description;
    if (category !== undefined) existing.category = category;
    if (date !== undefined) existing.date = date;
    if (startTime !== undefined) existing.startTime = startTime;
    if (endTime !== undefined) existing.endTime = endTime;
    if (venue !== undefined) existing.venue = venue;
    if (capacity !== undefined) existing.capacity = Number(capacity);
    if (status !== undefined) existing.status = status;
    if (mentor !== undefined) existing.mentor = mentor || null;
    if (checkInCode !== undefined && checkInCode.trim()) {
      existing.checkInCode = checkInCode.trim().toUpperCase();
    }
    if (tags !== undefined) {
      existing.tags = Array.isArray(tags)
        ? tags
        : typeof tags === 'string'
          ? tags.split(',').map((t) => t.trim()).filter(Boolean)
          : [];
    }

    await existing.save();

    const newMentor = existing.mentor ? String(existing.mentor) : null;
    if (previousMentor && previousMentor !== newMentor) {
      await Mentor.findByIdAndUpdate(previousMentor, {
        $pull: { assignedWorkshops: existing._id },
      });
    }
    if (newMentor && newMentor !== previousMentor) {
      await Mentor.findByIdAndUpdate(newMentor, {
        $addToSet: { assignedWorkshops: existing._id },
      });
    }

    const populated = await Workshop.findById(existing._id).populate({
      path: 'mentor',
      populate: { path: 'user', select: 'name email department' },
    });

    const [enriched] = await attachWorkshopMetrics([populated]);

    const stats = await getDashboardStats();
    emitEvent('workshop:updated', { action: 'updated', workshop: enriched });
    emitEvent('dashboard:stats', stats);

    res.json({
      success: true,
      message: 'Workshop updated successfully.',
      workshop: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete workshop and related registrations/attendance
// @route   DELETE /api/workshops/:id
// @access  Private (Admin)
const deleteWorkshop = async (req, res, next) => {
  try {
    const workshop = await Workshop.findById(req.params.id);
    if (!workshop) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found.',
      });
    }

    await Promise.all([
      Attendance.deleteMany({ workshop: workshop._id }),
      Registration.deleteMany({ workshop: workshop._id }),
      workshop.mentor
        ? Mentor.findByIdAndUpdate(workshop.mentor, {
            $pull: { assignedWorkshops: workshop._id },
          })
        : Promise.resolve(),
      workshop.deleteOne(),
    ]);

    const stats = await getDashboardStats();
    emitEvent('workshop:updated', { action: 'deleted', workshopId: req.params.id });
    emitEvent('dashboard:stats', stats);

    res.json({
      success: true,
      message: 'Workshop deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWorkshops,
  getWorkshopById,
  createWorkshop,
  updateWorkshop,
  deleteWorkshop,
};
