const express = require('express');
const { body } = require('express-validator');
const {
  getMentors,
  getMentorDashboard,
  upsertProjectReview,
} = require('../controllers/mentorController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', protect, authorize('admin', 'mentor'), getMentors);
router.get('/dashboard', protect, authorize('mentor', 'admin'), getMentorDashboard);
router.post(
  '/reviews',
  protect,
  authorize('mentor', 'admin'),
  [
    body('workshopId').isMongoId().withMessage('Valid workshop ID is required'),
    body('studentId').isMongoId().withMessage('Valid student ID is required'),
    body('projectTitle').trim().notEmpty().withMessage('Project title is required'),
    body('progressPercentage')
      .optional()
      .isInt({ min: 0, max: 100 })
      .withMessage('Progress must be between 0 and 100'),
  ],
  handleValidationErrors,
  upsertProjectReview
);

module.exports = router;
