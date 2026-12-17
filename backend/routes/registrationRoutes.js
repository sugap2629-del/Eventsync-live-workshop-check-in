const express = require('express');
const { body } = require('express-validator');
const {
  registerForWorkshop,
  getMyRegistrations,
  getAllRegistrations,
  approveRegistration,
  rejectRegistration,
} = require('../controllers/registrationController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/',
  protect,
  authorize('student'),
  [body('workshopId').isMongoId().withMessage('Valid workshop ID is required')],
  handleValidationErrors,
  registerForWorkshop
);

router.get('/my', protect, authorize('student'), getMyRegistrations);
router.get('/', protect, authorize('admin', 'mentor'), getAllRegistrations);
router.patch('/:id/approve', protect, authorize('admin'), approveRegistration);
router.patch('/:id/reject', protect, authorize('admin'), rejectRegistration);

module.exports = router;
