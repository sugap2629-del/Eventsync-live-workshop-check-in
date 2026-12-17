const express = require('express');
const { getAttendanceReport, downloadAttendanceCsv } = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/attendance', protect, authorize('admin', 'mentor'), getAttendanceReport);
router.get('/attendance/csv', protect, authorize('admin', 'mentor'), downloadAttendanceCsv);

module.exports = router;
