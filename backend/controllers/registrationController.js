const Registration = require('../models/Registration');
const Workshop = require('../models/Workshop');
const Attendance = require('../models/Attendance');
const Mentor = require('../models/Mentor');
const { generateCheckInCredentials } = require('../utils/qrHelper');
const { emitEvent } = require('../socket/socketHandler');
const { getDashboardStats } = require('../utils/statsHelper');

// @desc    Register logged-in student for a workshop
// @route   POST /api/registrations
// @access  Private (Student)
const registerForWorkshop = async (req, res, next) => {
  try {
    const { workshopId, notes } = req.body;

    const workshop = await Workshop.findById(workshopId);
    if (!workshop) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found.',
      });
    }

    if (workshop.status === 'cancelled' || workshop.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: `Cannot register for a ${workshop.status} workshop.`,
      });
    }

    const existing = await Registration.findOne({
      student: req.user._id,
      workshop: workshop._id,
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `You have already registered for this workshop (Status: ${existing.status}).`,
      });
    }

    const registration = await Registration.create({
      student: req.user._id,
      workshop: workshop._id,
      status: 'pending',
      notes: notes || '',
    });

    const populated = await Registration.findById(registration._id)
      .populate('student', 'name email studentId department year')
      .populate('workshop', 'title category date startTime endTime venue status');

    const stats = await getDashboardStats();
    emitEvent('registration:updated', { action: 'created', registration: populated });
    emitEvent('dashboard:stats', stats);

    res.status(201).json({
      success: true,
      message: 'Registration submitted! Awaiting organizer approval.',
      registration: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current student's registrations with QR pass & attendance status
// @route   GET /api/registrations/my
// @access  Private (Student)
const getMyRegistrations = async (req, res, next) => {
  try {
    const registrations = await Registration.find({ student: req.user._id })
      .populate({
        path: 'workshop',
        populate: {
          path: 'mentor',
          populate: { path: 'user', select: 'name email' },
        },
      })
      .sort({ createdAt: -1 });

    const regIds = registrations.map((r) => r._id);
    const studentIds = registrations.length ? [req.user._id] : [];
    const workshopIds = registrations.map((r) => r.workshop?._id).filter(Boolean);
    const [attendances, mentors] = await Promise.all([
      Attendance.find({ registration: { $in: regIds } }),
      Mentor.find({
        projectNotes: {
          $elemMatch: {
            student: { $in: studentIds },
            workshop: { $in: workshopIds },
          },
        },
      }).select('projectNotes'),
    ]);
    const attMap = new Map(attendances.map((a) => [String(a.registration), a]));
    const reviewMap = new Map();
    mentors.forEach((m) => {
      m.projectNotes.forEach((note) => {
        const key = `${String(note.workshop)}:${String(note.student)}`;
        if (
          workshopIds.some((id) => String(id) === String(note.workshop)) &&
          studentIds.some((id) => String(id) === String(note.student))
        ) {
          reviewMap.set(key, note);
        }
      });
    });

    const enriched = registrations.map((reg) => {
      const obj = reg.toObject();
      const att = attMap.get(String(reg._id)) || null;
      const reviewKey = `${String(reg.workshop?._id)}:${String(reg.student?._id || reg.student)}`;
      const projectReview = reviewMap.get(reviewKey) || null;
      return {
        ...obj,
        attendance: att,
        isCheckedIn: Boolean(att && att.status === 'present'),
        projectReview,
      };
    });

    res.json({
      success: true,
      count: enriched.length,
      registrations: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all registrations (filterable by status, workshopId, search)
// @route   GET /api/registrations
// @access  Private (Admin, Mentor)
const getAllRegistrations = async (req, res, next) => {
  try {
    const { status, workshopId, search } = req.query;
    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }
    if (workshopId && workshopId !== 'all') {
      query.workshop = workshopId;
    }

    let registrations = await Registration.find(query)
      .populate('student', 'name email studentId department year phone')
      .populate('workshop', 'title category date startTime endTime venue capacity status')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      registrations = registrations.filter(
        (r) =>
          r.student?.name?.toLowerCase().includes(q) ||
          r.student?.email?.toLowerCase().includes(q) ||
          r.student?.studentId?.toLowerCase().includes(q) ||
          r.checkInId?.toLowerCase().includes(q) ||
          r.workshop?.title?.toLowerCase().includes(q)
      );
    }

    const regIds = registrations.map((r) => r._id);
    const studentIds = registrations.map((r) => r.student?._id).filter(Boolean);
    const workshopIds = registrations.map((r) => r.workshop?._id).filter(Boolean);
    const relevantPairs = new Set(
      registrations.map((r) => `${String(r.workshop?._id)}:${String(r.student?._id)}`)
    );
    const [attendances, mentors] = await Promise.all([
      Attendance.find({ registration: { $in: regIds } }),
      Mentor.find({
        projectNotes: {
          $elemMatch: {
            student: { $in: studentIds },
            workshop: { $in: workshopIds },
          },
        },
      }).select('projectNotes'),
    ]);
    const attMap = new Map(attendances.map((a) => [String(a.registration), a]));
    const reviewMap = new Map();
    mentors.forEach((m) => {
      m.projectNotes.forEach((note) => {
        const key = `${String(note.workshop)}:${String(note.student)}`;
        if (relevantPairs.has(key)) {
          reviewMap.set(key, note);
        }
      });
    });

    const enriched = registrations.map((reg) => {
      const obj = reg.toObject();
      const att = attMap.get(String(reg._id)) || null;
      const reviewKey = `${String(reg.workshop?._id)}:${String(reg.student?._id)}`;
      const projectReview = reviewMap.get(reviewKey) || null;
      return {
        ...obj,
        attendance: att,
        isCheckedIn: Boolean(att && att.status === 'present'),
        projectReview,
      };
    });

    res.json({
      success: true,
      count: enriched.length,
      registrations: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve a student registration and generate unique QR pass
// @route   PATCH /api/registrations/:id/approve
// @access  Private (Admin)
const approveRegistration = async (req, res, next) => {
  try {
    const registration = await Registration.findById(req.params.id).populate('workshop');
    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found.',
      });
    }

    if (registration.status === 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Registration is already approved.',
      });
    }

    const approvedCount = await Registration.countDocuments({
      workshop: registration.workshop._id,
      status: 'approved',
    });

    if (approvedCount >= registration.workshop.capacity) {
      return res.status(400).json({
        success: false,
        message: `Workshop capacity (${registration.workshop.capacity}) has been reached.`,
      });
    }

    const { checkInId, qrToken, qrCodeDataUrl } = await generateCheckInCredentials({
      registrationId: registration._id,
      studentId: registration.student,
      workshopId: registration.workshop._id,
    });

    registration.status = 'approved';
    registration.checkInId = checkInId;
    registration.qrToken = qrToken;
    registration.qrCodeDataUrl = qrCodeDataUrl;
    registration.reviewedBy = req.user._id;
    registration.reviewedAt = new Date();
    registration.rejectionReason = '';

    await registration.save();

    const populated = await Registration.findById(registration._id)
      .populate('student', 'name email studentId department year')
      .populate('workshop', 'title category date startTime endTime venue status')
      .populate('reviewedBy', 'name email');

    const stats = await getDashboardStats();
    emitEvent('registration:updated', { action: 'approved', registration: populated });
    emitEvent('registration:updated', { action: 'approved', registration: populated }, `user:${registration.student}`);
    emitEvent('dashboard:stats', stats);

    res.json({
      success: true,
      message: 'Registration approved and QR pass generated.',
      registration: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject a student registration
// @route   PATCH /api/registrations/:id/reject
// @access  Private (Admin)
const rejectRegistration = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const registration = await Registration.findById(req.params.id);

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found.',
      });
    }

    const existingAttendance = await Attendance.findOne({ registration: registration._id });
    if (existingAttendance) {
      return res.status(400).json({
        success: false,
        message: 'Cannot reject a registration that already has checked-in attendance.',
      });
    }

    registration.status = 'rejected';
    registration.reviewedBy = req.user._id;
    registration.reviewedAt = new Date();
    registration.rejectionReason = reason || 'Does not meet workshop eligibility or seats full.';
    registration.checkInId = undefined;
    registration.qrToken = undefined;
    registration.qrCodeDataUrl = '';

    await registration.save();

    const populated = await Registration.findById(registration._id)
      .populate('student', 'name email studentId department year')
      .populate('workshop', 'title category date startTime endTime venue status')
      .populate('reviewedBy', 'name email');

    const stats = await getDashboardStats();
    emitEvent('registration:updated', { action: 'rejected', registration: populated });
    emitEvent('registration:updated', { action: 'rejected', registration: populated }, `user:${registration.student}`);
    emitEvent('dashboard:stats', stats);

    res.json({
      success: true,
      message: 'Registration rejected.',
      registration: populated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerForWorkshop,
  getMyRegistrations,
  getAllRegistrations,
  approveRegistration,
  rejectRegistration,
};
