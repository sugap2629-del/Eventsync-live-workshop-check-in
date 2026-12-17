const Workshop = require('../models/Workshop');
const Registration = require('../models/Registration');
const Attendance = require('../models/Attendance');

const getDashboardStats = async (workshopId = null) => {
  const workshopFilter = workshopId ? { _id: workshopId } : {};
  const regFilter = workshopId ? { workshop: workshopId } : {};
  const attFilter = workshopId ? { workshop: workshopId } : {};

  const [
    totalWorkshops,
    workshops,
    totalRegistrations,
    approvedRegistrations,
    pendingRegistrations,
    rejectedRegistrations,
    presentCount,
    recentCheckIns,
    allAttendance,
  ] = await Promise.all([
    Workshop.countDocuments(workshopFilter),
    Workshop.find(workshopFilter).select('title category date venue capacity status').sort({ date: 1 }),
    Registration.countDocuments(regFilter),
    Registration.countDocuments({ ...regFilter, status: 'approved' }),
    Registration.countDocuments({ ...regFilter, status: 'pending' }),
    Registration.countDocuments({ ...regFilter, status: 'rejected' }),
    Attendance.countDocuments({ ...attFilter, status: 'present' }),
    Attendance.find({ ...attFilter, status: 'present' })
      .populate('student', 'name email studentId department')
      .populate('workshop', 'title venue date')
      .populate('markedBy', 'name role')
      .sort({ checkedInAt: -1 })
      .limit(12),
    Attendance.find({ ...attFilter, status: 'present' })
      .select('workshop checkedInAt checkInMethod')
      .sort({ checkedInAt: 1 }),
  ]);

  const absentStudents = Math.max(0, approvedRegistrations - presentCount);
  const attendancePercentage =
    approvedRegistrations > 0 ? Math.round((presentCount / approvedRegistrations) * 100) : 0;

  // Per-workshop breakdown for charts
  const [regGrouped, attGrouped] = await Promise.all([
    Registration.aggregate([
      ...(workshopId ? [{ $match: { workshop: workshops[0]?._id } }] : []),
      {
        $group: {
          _id: '$workshop',
          total: { $sum: 1 },
          approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        },
      },
    ]),
    Attendance.aggregate([
      ...(workshopId ? [{ $match: { workshop: workshops[0]?._id, status: 'present' } }] : [{ $match: { status: 'present' } }]),
      {
        $group: {
          _id: '$workshop',
          present: { $sum: 1 },
        },
      },
    ]),
  ]);

  const regMap = new Map(regGrouped.map((r) => [String(r._id), r]));
  const attMap = new Map(attGrouped.map((a) => [String(a._id), a.present]));

  const workshopChartData = workshops.map((ws) => {
    const idStr = String(ws._id);
    const regInfo = regMap.get(idStr) || { total: 0, approved: 0, pending: 0 };
    const present = attMap.get(idStr) || 0;
    const absent = Math.max(0, regInfo.approved - present);
    return {
      workshopId: idStr,
      name: ws.title.length > 22 ? `${ws.title.slice(0, 22)}...` : ws.title,
      fullTitle: ws.title,
      registered: regInfo.total,
      approved: regInfo.approved,
      pending: regInfo.pending,
      present,
      absent,
      capacity: ws.capacity,
      rate: regInfo.approved > 0 ? Math.round((present / regInfo.approved) * 100) : 0,
    };
  });

  // Check-in timeline grouped by hour
  const timelineMap = new Map();
  allAttendance.forEach((record) => {
    const dt = new Date(record.checkedInAt);
    const label = dt.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const hourBucket = `${String(dt.getHours()).padStart(2, '0')}:00`;
    const existing = timelineMap.get(hourBucket) || { time: hourBucket, label, checkIns: 0 };
    existing.checkIns += 1;
    timelineMap.set(hourBucket, existing);
  });

  const timelineData = Array.from(timelineMap.values()).sort((a, b) =>
    a.time.localeCompare(b.time)
  );

  return {
    summary: {
      totalWorkshops,
      totalRegisteredStudents: totalRegistrations,
      approvedRegistrations,
      pendingRegistrations,
      rejectedRegistrations,
      presentStudents: presentCount,
      absentStudents,
      attendancePercentage,
    },
    workshopChartData,
    timelineData,
    recentCheckIns,
  };
};

module.exports = { getDashboardStats };
