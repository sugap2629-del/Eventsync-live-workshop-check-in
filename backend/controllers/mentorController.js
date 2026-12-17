const Mentor = require('../models/Mentor');
const Workshop = require('../models/Workshop');
const Registration = require('../models/Registration');
const Attendance = require('../models/Attendance');

// @desc    Get all mentors (for admin assignment & directory)
// @route   GET /api/mentors
// @access  Private (Admin, Mentor)
const getMentors = async (req, res, next) => {
  try {
    const mentors = await Mentor.find()
      .populate('user', 'name email department')
      .populate('assignedWorkshops', 'title date status venue');

    res.json({
      success: true,
      count: mentors.length,
      mentors,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get mentor dashboard data (assigned workshops, student progress, attendance, project reviews)
// @route   GET /api/mentors/dashboard
// @access  Private (Mentor, Admin)
const getMentorDashboard = async (req, res, next) => {
  try {
    let mentorDoc = null;
    if (req.user.role === 'mentor') {
      mentorDoc = await Mentor.findOne({ user: req.user._id }).populate(
        'user',
        'name email department'
      );
    } else if (req.query.mentorId) {
      mentorDoc = await Mentor.findById(req.query.mentorId).populate(
        'user',
        'name email department'
      );
    } else {
      mentorDoc = await Mentor.findOne().populate('user', 'name email department');
    }

    if (!mentorDoc) {
      return res.status(404).json({
        success: false,
        message: 'Mentor profile not found.',
      });
    }

    const assignedWorkshops = await Workshop.find({
      $or: [{ mentor: mentorDoc._id }, { _id: { $in: mentorDoc.assignedWorkshops || [] } }],
    }).sort({ date: 1 });

    const workshopIds = assignedWorkshops.map((w) => w._id);

    const [registrations, attendances] = await Promise.all([
      Registration.find({ workshop: { $in: workshopIds } })
        .populate('student', 'name email studentId department year')
        .populate('workshop', 'title date venue status')
        .sort({ createdAt: -1 }),
      Attendance.find({ workshop: { $in: workshopIds }, status: 'present' }),
    ]);

    const attMap = new Map(attendances.map((a) => [String(a.registration), a]));

    await mentorDoc.populate([
      { path: 'projectNotes.student', select: 'name email studentId department' },
      { path: 'projectNotes.workshop', select: 'title date' },
    ]);

    const reviewMap = new Map(
      mentorDoc.projectNotes.map((n) => [
        `${String(n.workshop?._id || n.workshop)}:${String(n.student?._id || n.student)}`,
        n,
      ])
    );

    const studentProgress = registrations.map((reg) => {
      const att = attMap.get(String(reg._id));
      const key = `${String(reg.workshop?._id)}:${String(reg.student?._id)}`;
      const review = reviewMap.get(key) || null;
      return {
        registrationId: reg._id,
        student: reg.student,
        workshop: reg.workshop,
        registrationStatus: reg.status,
        checkInId: reg.checkInId || '-',
        attendanceStatus: att ? 'present' : reg.status === 'approved' ? 'absent' : 'pending',
        checkedInAt: att ? att.checkedInAt : null,
        projectReview: review,
      };
    });

    const totalApproved = registrations.filter((r) => r.status === 'approved').length;
    const totalPending = registrations.filter((r) => r.status === 'pending').length;
    const totalPresent = attendances.length;

    res.json({
      success: true,
      mentor: {
        _id: mentorDoc._id,
        user: mentorDoc.user,
        specialization: mentorDoc.specialization,
        designation: mentorDoc.designation,
        bio: mentorDoc.bio,
      },
      summary: {
        assignedWorkshopsCount: assignedWorkshops.length,
        totalRegistrations: registrations.length,
        approvedStudents: totalApproved,
        pendingApprovals: totalPending,
        presentStudents: totalPresent,
        attendanceRate: totalApproved > 0 ? Math.round((totalPresent / totalApproved) * 100) : 0,
        reviewedProjects: mentorDoc.projectNotes.length,
      },
      assignedWorkshops,
      studentProgress,
      projectNotes: mentorDoc.projectNotes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add or update a student project implementation review
// @route   POST /api/mentors/reviews
// @access  Private (Mentor, Admin)
const upsertProjectReview = async (req, res, next) => {
  try {
    const { workshopId, studentId, projectTitle, progressPercentage, status, remarks } = req.body;

    let mentorDoc = await Mentor.findOne({ user: req.user._id });
    if (!mentorDoc && req.user.role === 'admin') {
      const ws = await Workshop.findById(workshopId);
      if (ws?.mentor) {
        mentorDoc = await Mentor.findById(ws.mentor);
      }
    }

    if (!mentorDoc) {
      return res.status(404).json({
        success: false,
        message: 'Mentor profile not found for review submission.',
      });
    }

    const existingIdx = mentorDoc.projectNotes.findIndex(
      (n) => String(n.workshop) === String(workshopId) && String(n.student) === String(studentId)
    );

    const payload = {
      workshop: workshopId,
      student: studentId,
      projectTitle,
      progressPercentage: Number(progressPercentage) || 0,
      status: status || 'Reviewed',
      remarks: remarks || '',
      reviewedAt: new Date(),
    };

    if (existingIdx >= 0) {
      mentorDoc.projectNotes[existingIdx] = {
        ...mentorDoc.projectNotes[existingIdx].toObject(),
        ...payload,
      };
    } else {
      mentorDoc.projectNotes.push(payload);
    }

    await mentorDoc.save();

    res.status(200).json({
      success: true,
      message: 'Project review saved successfully.',
      projectNotes: mentorDoc.projectNotes,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMentors,
  getMentorDashboard,
  upsertProjectReview,
};
