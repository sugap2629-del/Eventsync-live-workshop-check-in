const Registration = require('../models/Registration');
const Attendance = require('../models/Attendance');
const { buildCsvString } = require('../utils/csvExporter');

const buildReportDataset = async ({ workshopId, status }) => {
  const regQuery = {};
  if (workshopId && workshopId !== 'all') {
    regQuery.workshop = workshopId;
  }
  if (status && status !== 'all' && ['pending', 'approved', 'rejected'].includes(status)) {
    regQuery.status = status;
  }

  const registrations = await Registration.find(regQuery)
    .populate('student', 'name email studentId department year phone')
    .populate('workshop', 'title category date startTime endTime venue')
    .sort({ createdAt: -1 });

  const regIds = registrations.map((r) => r._id);
  const attendances = await Attendance.find({ registration: { $in: regIds } }).populate(
    'markedBy',
    'name'
  );
  const attMap = new Map(attendances.map((a) => [String(a.registration), a]));

  let rows = registrations.map((reg) => {
    const att = attMap.get(String(reg._id));
    let attendanceStatus = 'Not Checked In';
    if (att) {
      attendanceStatus = att.status === 'present' ? 'Present' : 'Absent';
    } else if (reg.status === 'approved') {
      attendanceStatus = 'Absent';
    } else if (reg.status === 'pending') {
      attendanceStatus = 'Pending Approval';
    } else if (reg.status === 'rejected') {
      attendanceStatus = 'Rejected';
    }

    return {
      registrationId: String(reg._id),
      checkInId: reg.checkInId || '-',
      studentName: reg.student?.name || 'Unknown',
      email: reg.student?.email || '-',
      studentId: reg.student?.studentId || '-',
      department: reg.student?.department || '-',
      year: reg.student?.year || '-',
      workshopTitle: reg.workshop?.title || 'Unknown',
      workshopCategory: reg.workshop?.category || '-',
      workshopDate: reg.workshop?.date
        ? new Date(reg.workshop.date).toISOString().split('T')[0]
        : '-',
      venue: reg.workshop?.venue || '-',
      registrationStatus: reg.status,
      attendanceStatus,
      checkInMethod: att ? att.checkInMethod : '-',
      checkedInAt: att ? new Date(att.checkedInAt).toLocaleString() : '-',
      markedBy: att?.markedBy?.name || '-',
    };
  });

  if (status === 'present') {
    rows = rows.filter((r) => r.attendanceStatus === 'Present');
  } else if (status === 'absent') {
    rows = rows.filter((r) => r.attendanceStatus === 'Absent');
  }

  const summary = {
    totalRecords: rows.length,
    approvedCount: rows.filter((r) => r.registrationStatus === 'approved').length,
    presentCount: rows.filter((r) => r.attendanceStatus === 'Present').length,
    absentCount: rows.filter((r) => r.attendanceStatus === 'Absent').length,
  };

  return { rows, summary };
};

// @desc    Get JSON attendance report
// @route   GET /api/reports/attendance
// @access  Private (Admin, Mentor)
const getAttendanceReport = async (req, res, next) => {
  try {
    const { workshopId, status } = req.query;
    const data = await buildReportDataset({ workshopId, status });

    res.json({
      success: true,
      ...data,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download attendance report as CSV
// @route   GET /api/reports/attendance/csv
// @access  Private (Admin, Mentor)
const downloadAttendanceCsv = async (req, res, next) => {
  try {
    const { workshopId, status } = req.query;
    const { rows } = await buildReportDataset({ workshopId, status });

    const headers = [
      'Check-in ID',
      'Student Name',
      'Email',
      'Student ID',
      'Department',
      'Year',
      'Workshop',
      'Category',
      'Workshop Date',
      'Venue',
      'Registration Status',
      'Attendance Status',
      'Check-in Method',
      'Checked-in At',
      'Verified By',
    ];

    const csvRows = rows.map((r) => [
      r.checkInId,
      r.studentName,
      r.email,
      r.studentId,
      r.department,
      r.year,
      r.workshopTitle,
      r.workshopCategory,
      r.workshopDate,
      r.venue,
      r.registrationStatus,
      r.attendanceStatus,
      r.checkInMethod,
      r.checkedInAt,
      r.markedBy,
    ]);

    const csvContent = buildCsvString(headers, csvRows);
    const filename = `eventsync-attendance-report-${new Date().toISOString().slice(0, 10)}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAttendanceReport,
  downloadAttendanceCsv,
};
