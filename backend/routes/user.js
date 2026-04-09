const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const User = require('../models/User');

const router = express.Router();

// All routes are protected
router.use(protect);

// @desc    Get user profile
// @route   GET /api/user/profile
// @access  Private
router.get('/profile', (req, res) => {
  res.status(200).json({
    status: 'success',
    data: req.user
  });
});

// @desc    Update user profile
// @route   PUT /api/user/profile
// @access  Private
router.put('/profile', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Profile updated successfully'
  });
});

// @desc    Get all users (admin only)
// @route   GET /api/user
// @access  Private/Admin
router.get('/', authorize('admin'), (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Get all users'
  });
});

// @desc    Get all doctors
// @route   GET /api/user/doctors
// @access  Private
router.get('/doctors', async (req, res) => {
  try {
    const doctors = await User.find({ 
      role: 'doctor'
      // Removed isVerified filter to show all doctors
    }).select('name email phone doctorInfo');

    res.status(200).json({
      status: 'success',
      data: doctors
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error fetching doctors'
    });
  }
});

module.exports = router; 