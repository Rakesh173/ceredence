const express = require('express');
const User = require('../models/User');
const Promise = require('../models/Promise');
const { authenticateToken, canAccessResource } = require('../middleware/auth');
const { validate, userUpdateSchema, paginationSchema } = require('../middleware/validation');
const { asyncHandler, NotFoundError, ForbiddenError } = require('../middleware/errorHandler');

const router = express.Router();

// @desc    Get current user profile
// @route   GET /api/users/profile
// @access  Private
router.get('/profile', asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-__v');
  
  if (!user) {
    throw new NotFoundError('User not found');
  }

  res.json({
    success: true,
    data: { user }
  });
}));

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
router.put('/profile', validate(userUpdateSchema), asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  
  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Update user fields
  Object.keys(req.body).forEach(key => {
    if (req.body[key] !== undefined) {
      user[key] = req.body[key];
    }
  });

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: { user }
  });
}));

// @desc    Get user statistics
// @route   GET /api/users/stats
// @access  Private
router.get('/stats', asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  
  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Get promise statistics
  const promises = await Promise.findByUser(user._id);
  
  const stats = {
    totalPromises: promises.length,
    activePromises: promises.filter(p => p.status === 'active').length,
    fulfilledPromises: promises.filter(p => p.status === 'fulfilled').length,
    brokenPromises: promises.filter(p => p.status === 'broken').length,
    overduePromises: promises.filter(p => p.status === 'overdue').length,
    successRate: user.successRate,
    avgCompletionTime: user.avgCompletionTime,
    totalStaked: user.totalStaked,
    promBalance: user.promBalance,
    promiseScore: user.promiseScore
  };

  res.json({
    success: true,
    data: { stats }
  });
}));

// @desc    Get user's promises
// @route   GET /api/users/promises
// @access  Private
router.get('/promises', validate(paginationSchema, 'query'), asyncHandler(async (req, res) => {
  const { page, limit, sort, order } = req.query;
  const skip = (page - 1) * limit;

  // Build sort object
  const sortObj = {};
  if (sort) {
    sortObj[sort] = order === 'asc' ? 1 : -1;
  } else {
    sortObj.createdAt = -1; // Default sort by creation date
  }

  const promises = await Promise.find({ creator: req.user._id })
    .sort(sortObj)
    .skip(skip)
    .limit(limit)
    .populate('creator', 'name email');

  const total = await Promise.countDocuments({ creator: req.user._id });

  res.json({
    success: true,
    data: {
      promises,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// @desc    Get user by ID (for HR users)
// @route   GET /api/users/:id
// @access  Private (HR only)
router.get('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if user is HR or accessing their own profile
  if (!req.user.isHR && req.user._id.toString() !== id) {
    throw new ForbiddenError('Access denied');
  }

  const user = await User.findById(id).select('-__v');
  
  if (!user) {
    throw new NotFoundError('User not found');
  }

  // If HR user, check if they can access this user's data
  if (req.user.isHR && !canAccessResource(req.user, { creatorEmail: user.email })) {
    throw new ForbiddenError('Access denied: Different company');
  }

  res.json({
    success: true,
    data: { user }
  });
}));

// @desc    Get user's promise history
// @route   GET /api/users/:id/promises
// @access  Private (HR or self)
router.get('/:id/promises', validate(paginationSchema, 'query'), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { page, limit, sort, order } = req.query;
  const skip = (page - 1) * limit;

  // Check permissions
  if (!req.user.isHR && req.user._id.toString() !== id) {
    throw new ForbiddenError('Access denied');
  }

  const targetUser = await User.findById(id);
  if (!targetUser) {
    throw new NotFoundError('User not found');
  }

  // If HR user, check company access
  if (req.user.isHR && !canAccessResource(req.user, { creatorEmail: targetUser.email })) {
    throw new ForbiddenError('Access denied: Different company');
  }

  // Build sort object
  const sortObj = {};
  if (sort) {
    sortObj[sort] = order === 'asc' ? 1 : -1;
  } else {
    sortObj.createdAt = -1;
  }

  const promises = await Promise.find({ creator: id })
    .sort(sortObj)
    .skip(skip)
    .limit(limit)
    .populate('creator', 'name email');

  const total = await Promise.countDocuments({ creator: id });

  res.json({
    success: true,
    data: {
      promises,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// @desc    Update user's PROM balance
// @route   PUT /api/users/:id/prom-balance
// @access  Private (HR only)
router.put('/:id/prom-balance', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { amount, reason } = req.body;

  if (!req.user.isHR) {
    throw new ForbiddenError('HR access required');
  }

  const user = await User.findById(id);
  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Check company access
  if (!canAccessResource(req.user, { creatorEmail: user.email })) {
    throw new ForbiddenError('Access denied: Different company');
  }

  if (typeof amount !== 'number') {
    throw new Error('Amount must be a number');
  }

  await user.updatePromBalance(amount);

  res.json({
    success: true,
    message: 'PROM balance updated successfully',
    data: {
      user: {
        id: user._id,
        promBalance: user.promBalance
      }
    }
  });
}));

// @desc    Deactivate user account
// @route   PUT /api/users/:id/deactivate
// @access  Private (HR only)
router.put('/:id/deactivate', asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!req.user.isHR) {
    throw new ForbiddenError('HR access required');
  }

  const user = await User.findById(id);
  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Check company access
  if (!canAccessResource(req.user, { creatorEmail: user.email })) {
    throw new ForbiddenError('Access denied: Different company');
  }

  user.isActive = false;
  await user.save();

  res.json({
    success: true,
    message: 'User account deactivated successfully'
  });
}));

// @desc    Reactivate user account
// @route   PUT /api/users/:id/reactivate
// @access  Private (HR only)
router.put('/:id/reactivate', asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!req.user.isHR) {
    throw new ForbiddenError('HR access required');
  }

  const user = await User.findById(id);
  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Check company access
  if (!canAccessResource(req.user, { creatorEmail: user.email })) {
    throw new ForbiddenError('Access denied: Different company');
  }

  user.isActive = true;
  await user.save();

  res.json({
    success: true,
    message: 'User account reactivated successfully'
  });
}));

// @desc    Search users (HR only)
// @route   GET /api/users/search
// @access  Private (HR only)
router.get('/search', validate(paginationSchema, 'query'), asyncHandler(async (req, res) => {
  const { q, page, limit, sort, order } = req.query;
  const skip = (page - 1) * limit;

  if (!req.user.isHR) {
    throw new ForbiddenError('HR access required');
  }

  if (!q) {
    throw new Error('Search query is required');
  }

  // Build search query
  const searchQuery = {
    company: req.user.company,
    isActive: true,
    $or: [
      { name: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
      { department: { $regex: q, $options: 'i' } }
    ]
  };

  // Build sort object
  const sortObj = {};
  if (sort) {
    sortObj[sort] = order === 'asc' ? 1 : -1;
  } else {
    sortObj.promiseScore = -1; // Default sort by promise score
  }

  const users = await User.find(searchQuery)
    .sort(sortObj)
    .skip(skip)
    .limit(limit)
    .select('-__v');

  const total = await User.countDocuments(searchQuery);

  res.json({
    success: true,
    data: {
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// @desc    Get company users (HR only)
// @route   GET /api/users/company/all
// @access  Private (HR only)
router.get('/company/all', validate(paginationSchema, 'query'), asyncHandler(async (req, res) => {
  const { page, limit, sort, order, department, role } = req.query;
  const skip = (page - 1) * limit;

  if (!req.user.isHR) {
    throw new ForbiddenError('HR access required');
  }

  // Build filter query
  const filterQuery = {
    company: req.user.company,
    isActive: true
  };

  if (department) {
    filterQuery.department = department;
  }

  if (role) {
    filterQuery.role = role;
  }

  // Build sort object
  const sortObj = {};
  if (sort) {
    sortObj[sort] = order === 'asc' ? 1 : -1;
  } else {
    sortObj.promiseScore = -1;
  }

  const users = await User.find(filterQuery)
    .sort(sortObj)
    .skip(skip)
    .limit(limit)
    .select('-__v');

  const total = await User.countDocuments(filterQuery);

  res.json({
    success: true,
    data: {
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

module.exports = router;
