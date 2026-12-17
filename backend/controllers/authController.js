const User = require('../models/User');
const Mentor = require('../models/Mentor');
const generateToken = require('../utils/generateToken');

const formatUserResponse = (user, mentorProfile = null) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  studentId: user.studentId || '',
  department: user.department || '',
  year: user.year || '',
  phone: user.phone || '',
  mentorId: mentorProfile ? mentorProfile._id : null,
  createdAt: user.createdAt,
});

// @desc    Register a new student account
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, email, password, studentId, department, year, phone } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const generatedStudentId =
      studentId && studentId.trim()
        ? studentId.trim().toUpperCase()
        : `STU${new Date().getFullYear()}${Math.floor(1000 + Math.random() * 9000)}`;

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: 'student',
      studentId: generatedStudentId,
      department: department || 'Computer Science',
      year: year || '3rd Year',
      phone: phone || '',
    });

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      message: 'Student registration successful.',
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact the organizer.',
      });
    }

    let mentorProfile = null;
    if (user.role === 'mentor') {
      mentorProfile = await Mentor.findOne({ user: user._id }).select('_id');
    }

    const token = generateToken(user._id, user.role);

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: formatUserResponse(user, mentorProfile),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    let mentorProfile = null;
    if (req.user.role === 'mentor') {
      mentorProfile = await Mentor.findOne({ user: req.user._id }).select('_id specialization designation');
    }

    res.json({
      success: true,
      user: formatUserResponse(req.user, mentorProfile),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users (optional role filter)
// @route   GET /api/auth/users
// @access  Private (Admin)
const getAllUsers = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.role) {
      filter.role = req.query.role;
    }

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  getAllUsers,
};
