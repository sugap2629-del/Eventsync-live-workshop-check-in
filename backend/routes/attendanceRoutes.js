const express = require('express');
const { body } = require('express-validator');
const {
  checkInStudent,
  manualMarkAttendance,
  getLiveStats,
  getAttendanceList,
  getMyAttendance,
} = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post('/checkin', protect, authorize('admin', 'student'), checkInStudent);

router.post(
  '/manual',
  protect,
  authorize('admin'),
  [
    body('registrationId').isMongoId().withMessage('Valid registration ID is required'),
    body('status').optional().isIn(['present', 'absent']).withMessage('Status must be present or absent'),
  ],
  handleValidationErrors,
  manualMarkAttendance
);

router.get('/stats', protect, authorize('admin', 'mentor'), getLiveStats);
router.get('/my', protect, authorize('student'), getMyAttendance);
router.get('/', protect, authorize('admin', 'mentor'), getAttendanceList);

module.exports = router;
