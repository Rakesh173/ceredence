const express = require('express');
const Promise = require('../models/Promise');
const User = require('../models/User');
const { authenticateToken, canAccessResource } = require('../middleware/auth');
const { 
  validate, 
  promiseCreateSchema, 
  promiseUpdateSchema, 
  promiseActionSchema,
  paginationSchema,
  searchSchema
} = require('../middleware/validation');
const { asyncHandler, NotFoundError, ForbiddenError, BusinessLogicError } = require('../middleware/errorHandler');

const router = express.Router();

// @desc    Create new promise
// @route   POST /api/promises
// @access  Private
router.post('/', validate(promiseCreateSchema), asyncHandler(async (req, res) => {
  const { title, description, category, deadline, stake, tags, priority, estimatedHours, milestones } = req.body;

  // Check if user has sufficient PROM balance
  if (req.user.promBalance < stake) {
    throw new BusinessLogicError('Insufficient PROM balance');
  }

  // Create promise
  const promise = new Promise({
    title,
    description,
    category,
    creator: req.user._id,
    creatorEmail: req.user.email,
    creatorWalletAddress: req.user.walletAddress,
    deadline,
    stake,
    tags: tags || [],
    priority: priority || 'medium',
    estimatedHours,
    milestones: milestones || []
  });

  await promise.save();

  // Update user statistics
  await req.user.updatePromiseStats('active', stake);
  await req.user.updatePromBalance(-stake);

  // Populate creator info
  await promise.populate('creator', 'name email');

  res.status(201).json({
    success: true,
    message: 'Promise created successfully',
    data: { promise }
  });
}));

// @desc    Get user's promises
// @route   GET /api/promises
// @access  Private
router.get('/', validate(paginationSchema, 'query'), asyncHandler(async (req, res) => {
  const { page, limit, sort, order, status, category } = req.query;
  const skip = (page - 1) * limit;

  // Build filter query
  const filterQuery = { creator: req.user._id };
  
  if (status) {
    filterQuery.status = status;
  }
  
  if (category) {
    filterQuery.category = category;
  }

  // Build sort object
  const sortObj = {};
  if (sort) {
    sortObj[sort] = order === 'asc' ? 1 : -1;
  } else {
    sortObj.createdAt = -1;
  }

  const promises = await Promise.find(filterQuery)
    .sort(sortObj)
    .skip(skip)
    .limit(limit)
    .populate('creator', 'name email');

  const total = await Promise.countDocuments(filterQuery);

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

// @desc    Get promise by ID
// @route   GET /api/promises/:id
// @access  Private
router.get('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const promise = await Promise.findById(id).populate('creator', 'name email');
  
  if (!promise) {
    throw new NotFoundError('Promise not found');
  }

  // Check if user can access this promise
  if (!canAccessResource(req.user, promise)) {
    throw new ForbiddenError('Access denied');
  }

  res.json({
    success: true,
    data: { promise }
  });
}));

// @desc    Update promise
// @route   PUT /api/promises/:id
// @access  Private
router.put('/:id', validate(promiseUpdateSchema), asyncHandler(async (req, res) => {
  const { id } = req.params;

  const promise = await Promise.findById(id);
  
  if (!promise) {
    throw new NotFoundError('Promise not found');
  }

  // Check if user can update this promise
  if (!canAccessResource(req.user, promise)) {
    throw new ForbiddenError('Access denied');
  }

  // Only allow updates for active promises
  if (promise.status !== 'active') {
    throw new BusinessLogicError('Only active promises can be updated');
  }

  // Update promise fields
  Object.keys(req.body).forEach(key => {
    if (req.body[key] !== undefined) {
      promise[key] = req.body[key];
    }
  });

  await promise.save();
  await promise.populate('creator', 'name email');

  res.json({
    success: true,
    message: 'Promise updated successfully',
    data: { promise }
  });
}));

// @desc    Fulfill or break promise
// @route   PUT /api/promises/:id/action
// @access  Private
router.put('/:id/action', validate(promiseActionSchema), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action, notes } = req.body;

  const promise = await Promise.findById(id);
  
  if (!promise) {
    throw new NotFoundError('Promise not found');
  }

  // Check if user can perform action on this promise
  if (!canAccessResource(req.user, promise)) {
    throw new ForbiddenError('Access denied');
  }

  // Only allow actions on active promises
  if (promise.status !== 'active') {
    throw new BusinessLogicError('Only active promises can be fulfilled or broken');
  }

  // Calculate score impact based on stake and action
  let scoreImpact = 0;
  if (action === 'fulfill') {
    scoreImpact = Math.floor(promise.stake / 10); // +1 point per 10 PROM staked
    await promise.markFulfilled(scoreImpact);
    
    // Return stake to user
    await req.user.updatePromBalance(promise.stake);
    await req.user.updatePromiseStats('fulfilled', promise.stake);
    await req.user.updatePromiseScore(scoreImpact);
  } else if (action === 'break') {
    scoreImpact = -Math.floor(promise.stake / 5); // -1 point per 5 PROM staked
    await promise.markBroken(scoreImpact);
    
    // Forfeit stake (not returned to user)
    await req.user.updatePromiseStats('broken', promise.stake);
    await req.user.updatePromiseScore(scoreImpact);
  }

  // Add notes if provided
  if (notes) {
    await promise.addComment(req.user._id, notes);
  }

  await promise.populate('creator', 'name email');

  res.json({
    success: true,
    message: `Promise ${action}ed successfully`,
    data: { 
      promise,
      scoreImpact
    }
  });
}));

// @desc    Add comment to promise
// @route   POST /api/promises/:id/comments
// @access  Private
router.post('/:id/comments', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { text } = req.body;

  if (!text || text.trim().length === 0) {
    throw new BusinessLogicError('Comment text is required');
  }

  const promise = await Promise.findById(id);
  
  if (!promise) {
    throw new NotFoundError('Promise not found');
  }

  // Check if user can access this promise
  if (!canAccessResource(req.user, promise)) {
    throw new ForbiddenError('Access denied');
  }

  await promise.addComment(req.user._id, text);
  await promise.populate('comments.user', 'name email');

  res.json({
    success: true,
    message: 'Comment added successfully',
    data: { promise }
  });
}));

// @desc    Add milestone to promise
// @route   POST /api/promises/:id/milestones
// @access  Private
router.post('/:id/milestones', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, description, dueDate } = req.body;

  if (!title || title.trim().length === 0) {
    throw new BusinessLogicError('Milestone title is required');
  }

  const promise = await Promise.findById(id);
  
  if (!promise) {
    throw new NotFoundError('Promise not found');
  }

  // Check if user can access this promise
  if (!canAccessResource(req.user, promise)) {
    throw new ForbiddenError('Access denied');
  }

  // Only allow milestone updates for active promises
  if (promise.status !== 'active') {
    throw new BusinessLogicError('Only active promises can have milestones added');
  }

  const milestoneData = {
    title,
    description,
    dueDate: dueDate ? new Date(dueDate) : undefined
  };

  await promise.addMilestone(milestoneData);
  await promise.populate('creator', 'name email');

  res.json({
    success: true,
    message: 'Milestone added successfully',
    data: { promise }
  });
}));

// @desc    Complete milestone
// @route   PUT /api/promises/:id/milestones/:milestoneId
// @access  Private
router.put('/:id/milestones/:milestoneId', asyncHandler(async (req, res) => {
  const { id, milestoneId } = req.params;

  const promise = await Promise.findById(id);
  
  if (!promise) {
    throw new NotFoundError('Promise not found');
  }

  // Check if user can access this promise
  if (!canAccessResource(req.user, promise)) {
    throw new ForbiddenError('Access denied');
  }

  // Only allow milestone completion for active promises
  if (promise.status !== 'active') {
    throw new BusinessLogicError('Only active promises can have milestones completed');
  }

  await promise.completeMilestone(milestoneId);
  await promise.populate('creator', 'name email');

  res.json({
    success: true,
    message: 'Milestone completed successfully',
    data: { promise }
  });
}));

// @desc    Search promises
// @route   GET /api/promises/search
// @access  Private
router.get('/search', validate(searchSchema, 'query'), asyncHandler(async (req, res) => {
  const { q, type, filters, page, limit } = req.query;
  const skip = (page - 1) * limit;

  let searchQuery = {};

  // Build search query based on user permissions
  if (req.user.isHR) {
    // HR users can search all promises in their company
    const companyUsers = await User.find({ company: req.user.company }).select('_id');
    const userIds = companyUsers.map(u => u._id);
    searchQuery.creator = { $in: userIds };
  } else {
    // Regular users can only search their own promises
    searchQuery.creator = req.user._id;
  }

  // Add search filters
  if (filters) {
    Object.keys(filters).forEach(key => {
      if (filters[key]) {
        searchQuery[key] = filters[key];
      }
    });
  }

  const promises = await Promise.search(q, searchQuery)
    .skip(skip)
    .limit(limit)
    .populate('creator', 'name email');

  const total = await Promise.countDocuments({
    ...searchQuery,
    $or: [
      { title: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
      { tags: { $in: [new RegExp(q, 'i')] } }
    ]
  });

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

// @desc    Get promise statistics
// @route   GET /api/promises/stats
// @access  Private
router.get('/stats', asyncHandler(async (req, res) => {
  let stats;

  if (req.user.isHR) {
    // HR users get company-wide stats
    const companyUsers = await User.find({ company: req.user.company }).select('_id');
    const userIds = companyUsers.map(u => u._id);
    
    stats = await Promise.getStats();
  } else {
    // Regular users get their own stats
    const userPromises = await Promise.findByUser(req.user._id);
    
    stats = {
      total: userPromises.length,
      active: userPromises.filter(p => p.status === 'active').length,
      fulfilled: userPromises.filter(p => p.status === 'fulfilled').length,
      broken: userPromises.filter(p => p.status === 'broken').length,
      overdue: userPromises.filter(p => p.status === 'overdue').length
    };
  }

  res.json({
    success: true,
    data: { stats }
  });
}));

// @desc    Get overdue promises
// @route   GET /api/promises/overdue
// @access  Private
router.get('/overdue', asyncHandler(async (req, res) => {
  let overduePromises;

  if (req.user.isHR) {
    // HR users can see all overdue promises in their company
    const companyUsers = await User.find({ company: req.user.company }).select('_id');
    const userIds = companyUsers.map(u => u._id);
    
    overduePromises = await Promise.find({
      creator: { $in: userIds },
      status: 'overdue'
    }).populate('creator', 'name email');
  } else {
    // Regular users can only see their own overdue promises
    overduePromises = await Promise.find({
      creator: req.user._id,
      status: 'overdue'
    }).populate('creator', 'name email');
  }

  res.json({
    success: true,
    data: { promises: overduePromises }
  });
}));

// @desc    Delete promise (only if active and no stakes)
// @route   DELETE /api/promises/:id
// @access  Private
router.delete('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const promise = await Promise.findById(id);
  
  if (!promise) {
    throw new NotFoundError('Promise not found');
  }

  // Check if user can delete this promise
  if (!canAccessResource(req.user, promise)) {
    throw new ForbiddenError('Access denied');
  }

  // Only allow deletion of active promises
  if (promise.status !== 'active') {
    throw new BusinessLogicError('Only active promises can be deleted');
  }

  // Return stake to user
  await req.user.updatePromBalance(promise.stake);
  await req.user.updatePromiseStats('active', -promise.stake);

  await Promise.findByIdAndDelete(id);

  res.json({
    success: true,
    message: 'Promise deleted successfully'
  });
}));

module.exports = router;
