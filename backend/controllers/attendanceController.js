const Attendance = require('../models/Attendance');
const Registration = require('../models/Registration');
const { parseQrInput } = require('../utils/qrHelper');
const { getDashboardStats } = require('../utils/statsHelper');
const { emitEvent } = require('../socket/socketHandler');

// @desc    Validate QR code or Check-in ID and mark attendance
// @route   POST /api/attendance/checkin
// @access  Private (Admin, Student with venue code)
const checkInStudent = async (req, res, next) => {
  try {
    const { qrData, checkInId, workshopId, workshopCode } = req.body;

    const parsed = parseQrInput(qrData || checkInId);
    if (!parsed || (!parsed.qrToken && !parsed.checkInId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid QR code or Check-in ID format.',
      });
    }

    let registration = null;
    if (parsed.qrToken) {
      registration = await Registration.findOne({ qrToken: parsed.qrToken })
        .populate('student', 'name email studentId department year')
        .populate('workshop', 'title date startTime endTime venue checkInCode status');
    } else if (parsed.checkInId) {
      registration = await Registration.findOne({
        checkInId: parsed.checkInId.trim().toUpperCase(),
      })
        .populate('student', 'name email studentId department year')
        .populate('workshop', 'title date startTime endTime venue checkInCode status');
    }

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'No matching registration found for this QR pass or Check-in ID.',
      });
    }

    if (registration.status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: `Check-in denied. Registration status is "${registration.status}". Only approved students can check in.`,
      });
    }

    if (workshopId && workshopId !== 'all' && String(registration.workshop._id) !== String(workshopId)) {
      return res.status(400).json({
        success: false,
        message: `This pass belongs to "${registration.workshop.title}", not the selected workshop.`,
      });
    }

    // If student is self-checking-in, enforce ownership & venue workshopCode
    let checkInMethod = parsed.qrToken ? 'qr_scan' : 'checkin_id';
    if (req.user.role === 'student') {
      if (String(registration.student._id) !== String(req.user._id)) {
        return res.status(403).json({
          success: false,
          message: 'You can only check in with your own approved pass.',
        });
      }
      const expectedCode = (registration.workshop.checkInCode || '').toUpperCase();
      if (!workshopCode || workshopCode.trim().toUpperCase() !== expectedCode) {
        return res.status(403).json({
          success: false,
          message: 'Invalid workshop venue check-in code. Ask the organizer for the active session code.',
        });
      }
      checkInMethod = 'self_code';
    }

    // Prevent duplicate attendance
    const existingAttendance = await Attendance.findOne({
      $or: [
        { registration: registration._id },
        { student: registration.student._id, workshop: registration.workshop._id },
      ],
    });

    if (existingAttendance) {
      return res.status(409).json({
        success: false,
        message: `Duplicate check-in prevented! ${registration.student.name} already checked in at ${new Date(
          existingAttendance.checkedInAt
        ).toLocaleTimeString()}.`,
        attendance: existingAttendance,
      });
    }

    const attendance = await Attendance.create({
      registration: registration._id,
      student: registration.student._id,
      workshop: registration.workshop._id,
      status: 'present',
      checkInMethod,
      checkedInAt: new Date(),
      markedBy: req.user._id,
    });

    const populatedAttendance = await Attendance.findById(attendance._id)
      .populate('student', 'name email studentId department year')
      .populate('workshop', 'title venue date startTime endTime')
      .populate('registration', 'checkInId status')
      .populate('markedBy', 'name role');

    const stats = await getDashboardStats();
    emitEvent('attendance:checkin', { attendance: populatedAttendance, stats });
    emitEvent('dashboard:stats', stats);
    emitEvent(
      'attendance:checkin',
      { attendance: populatedAttendance },
      `user:${registration.student._id}`
    );

    res.status(201).json({
      success: true,
      message: `Check-in successful for ${registration.student.name}!`,
      attendance: populatedAttendance,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Manually mark attendance for an approved registration (Admin)
// @route   POST /api/attendance/manual
// @access  Private (Admin)
const manualMarkAttendance = async (req, res, next) => {
  try {
    const { registrationId, status = 'present', remarks = '' } = req.body;

    const registration = await Registration.findById(registrationId)
      .populate('student', 'name email studentId department year')
      .populate('workshop', 'title date venue');

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found.',
      });
    }

    if (registration.status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Only approved students can have attendance marked.',
      });
    }

    const existing = await Attendance.findOne({ registration: registration._id });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Attendance already recorded for ${registration.student.name} (${existing.status}).`,
      });
    }

    const attendance = await Attendance.create({
      registration: registration._id,
      student: registration.student._id,
      workshop: registration.workshop._id,
      status,
      checkInMethod: 'manual',
      checkedInAt: new Date(),
      markedBy: req.user._id,
      remarks,
    });

    const populatedAttendance = await Attendance.findById(attendance._id)
      .populate('student', 'name email studentId department year')
      .populate('workshop', 'title venue date')
      .populate('registration', 'checkInId')
      .populate('markedBy', 'name role');

    const stats = await getDashboardStats();
    emitEvent('attendance:checkin', { attendance: populatedAttendance, stats });
    emitEvent('dashboard:stats', stats);

    res.status(201).json({
      success: true,
      message: `Manual attendance marked (${status}) for ${registration.student.name}.`,
      attendance: populatedAttendance,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get live attendance dashboard statistics
// @route   GET /api/attendance/stats
// @access  Private (Admin, Mentor)
const getLiveStats = async (req, res, next) => {
  try {
    const workshopId =
      req.query.workshopId && req.query.workshopId !== 'all' ? req.query.workshopId : null;
    const stats = await getDashboardStats(workshopId);

    res.json({
      success: true,
      ...stats,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get attendance records list
// @route   GET /api/attendance
// @access  Private (Admin, Mentor)
const getAttendanceList = async (req, res, next) => {
  try {
    const { workshopId } = req.query;
    const filter = {};
    if (workshopId && workshopId !== 'all') {
      filter.workshop = workshopId;
    }

    const records = await Attendance.find(filter)
      .populate('student', 'name email studentId department year')
      .populate('workshop', 'title date venue category')
      .populate('registration', 'checkInId status')
      .populate('markedBy', 'name role')
      .sort({ checkedInAt: -1 });

    res.json({
      success: true,
      count: records.length,
      attendance: records,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current student's personal attendance history
// @route   GET /api/attendance/my
// @access  Private (Student)
const getMyAttendance = async (req, res, next) => {
  try {
    const [records, approvedCount] = await Promise.all([
      Attendance.find({ student: req.user._id })
        .populate('workshop', 'title category date startTime endTime venue')
        .populate('registration', 'checkInId status')
        .sort({ checkedInAt: -1 }),
      Registration.countDocuments({ student: req.user._id, status: 'approved' }),
    ]);

    const presentCount = records.filter((r) => r.status === 'present').length;

    res.json({
      success: true,
      summary: {
        approvedWorkshops: approvedCount,
        attendedWorkshops: presentCount,
        attendanceRate: approvedCount > 0 ? Math.round((presentCount / approvedCount) * 100) : 0,
      },
      attendance: records,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  checkInStudent,
  manualMarkAttendance,
  getLiveStats,
  getAttendanceList,
  getMyAttendance,
};
