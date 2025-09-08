const express = require('express');
const User = require('../models/User');
const Promise = require('../models/Promise');
const Company = require('../models/Company');
const Analytics = require('../models/Analytics');
const { authenticateToken, requireHR } = require('../middleware/auth');
const { validate, paginationSchema, searchSchema } = require('../middleware/validation');
const { asyncHandler, NotFoundError, ForbiddenError } = require('../middleware/errorHandler');

const router = express.Router();

// Apply authentication and HR middleware to all routes
router.use(authenticateToken);
router.use(requireHR);

// @desc    Get HR dashboard overview
// @route   GET /api/hr/dashboard
// @access  Private (HR only)
router.get('/dashboard', asyncHandler(async (req, res) => {
  const company = req.user.company;

  // Get company statistics
  const companyDoc = await Company.findOne({ name: company });
  if (!companyDoc) {
    throw new NotFoundError('Company not found');
  }

  // Get user statistics
  const users = await User.findByCompany(company);
  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.isActive).length;
  const avgScore = totalUsers > 0 ? Math.round(users.reduce((sum, u) => sum + u.promiseScore, 0) / totalUsers) : 0;

  // Get promise statistics
  const promises = await Promise.find({
    creatorEmail: { $regex: `@${companyDoc.domain || '.*'}$`, $options: 'i' }
  });

  const totalPromises = promises.length;
  const activePromises = promises.filter(p => p.status === 'active').length;
  const fulfilledPromises = promises.filter(p => p.status === 'fulfilled').length;
  const brokenPromises = promises.filter(p => p.status === 'broken').length;
  const overduePromises = promises.filter(p => p.status === 'overdue').length;

  // Get top performers
  const topPerformers = await User.getTopPerformers(5);

  // Get recent activity
  const recentPromises = await Promise.find({
    creatorEmail: { $regex: `@${companyDoc.domain || '.*'}$`, $options: 'i' }
  })
    .sort({ createdAt: -1 })
    .limit(10)
    .populate('creator', 'name email');

  const dashboardData = {
    company: {
      name: company,
      totalUsers,
      activeUsers,
      avgScore
    },
    promises: {
      total: totalPromises,
      active: activePromises,
      fulfilled: fulfilledPromises,
      broken: brokenPromises,
      overdue: overduePromises
    },
    topPerformers: topPerformers.map(user => ({
      id: user._id,
      name: user.name,
      email: user.email,
      promiseScore: user.promiseScore,
      fulfilledPromises: user.fulfilledPromises
    })),
    recentActivity: recentPromises.map(promise => ({
      id: promise._id,
      title: promise.title,
      status: promise.status,
      creator: promise.creator,
      createdAt: promise.createdAt
    }))
  };

  res.json({
    success: true,
    data: dashboardData
  });
}));

// @desc    Get all employees
// @route   GET /api/hr/employees
// @access  Private (HR only)
router.get('/employees', validate(paginationSchema, 'query'), asyncHandler(async (req, res) => {
  const { page, limit, sort, order, department, role, search } = req.query;
  const skip = (page - 1) * limit;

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

  if (search) {
    filterQuery.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { department: { $regex: search, $options: 'i' } }
    ];
  }

  // Build sort object
  const sortObj = {};
  if (sort) {
    sortObj[sort] = order === 'asc' ? 1 : -1;
  } else {
    sortObj.promiseScore = -1; // Default sort by promise score
  }

  const employees = await User.find(filterQuery)
    .sort(sortObj)
    .skip(skip)
    .limit(limit)
    .select('-__v');

  const total = await User.countDocuments(filterQuery);

  res.json({
    success: true,
    data: {
      employees,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// @desc    Get employee details
// @route   GET /api/hr/employees/:id
// @access  Private (HR only)
router.get('/employees/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const employee = await User.findById(id);
  
  if (!employee) {
    throw new NotFoundError('Employee not found');
  }

  // Check if employee is in the same company
  if (employee.company !== req.user.company) {
    throw new ForbiddenError('Access denied: Different company');
  }

  // Get employee's promises
  const promises = await Promise.findByUser(id);

  const employeeData = {
    ...employee.toObject(),
    promises: {
      total: promises.length,
      active: promises.filter(p => p.status === 'active').length,
      fulfilled: promises.filter(p => p.status === 'fulfilled').length,
      broken: promises.filter(p => p.status === 'broken').length,
      overdue: promises.filter(p => p.status === 'overdue').length
    }
  };

  res.json({
    success: true,
    data: { employee: employeeData }
  });
}));

// @desc    Get employee's promise history
// @route   GET /api/hr/employees/:id/promises
// @access  Private (HR only)
router.get('/employees/:id/promises', validate(paginationSchema, 'query'), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { page, limit, sort, order, status, category } = req.query;
  const skip = (page - 1) * limit;

  const employee = await User.findById(id);
  
  if (!employee) {
    throw new NotFoundError('Employee not found');
  }

  // Check if employee is in the same company
  if (employee.company !== req.user.company) {
    throw new ForbiddenError('Access denied: Different company');
  }

  // Build filter query
  const filterQuery = { creator: id };
  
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

// @desc    Update employee PROM balance
// @route   PUT /api/hr/employees/:id/prom-balance
// @access  Private (HR only)
router.put('/employees/:id/prom-balance', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { amount, reason } = req.body;

  const employee = await User.findById(id);
  
  if (!employee) {
    throw new NotFoundError('Employee not found');
  }

  // Check if employee is in the same company
  if (employee.company !== req.user.company) {
    throw new ForbiddenError('Access denied: Different company');
  }

  if (typeof amount !== 'number') {
    throw new Error('Amount must be a number');
  }

  await employee.updatePromBalance(amount);

  res.json({
    success: true,
    message: 'PROM balance updated successfully',
    data: {
      employee: {
        id: employee._id,
        name: employee.name,
        promBalance: employee.promBalance
      }
    }
  });
}));

// @desc    Get company analytics
// @route   GET /api/hr/analytics
// @access  Private (HR only)
router.get('/analytics', validate(paginationSchema, 'query'), asyncHandler(async (req, res) => {
  const { period, startDate, endDate } = req.query;

  // Get latest analytics for the company
  const analytics = await Analytics.getLatest(req.user.company, period || 'monthly');

  if (!analytics) {
    // Generate analytics if not exists
    const newAnalytics = await Analytics.generateForPeriod(req.user.company, period || 'monthly');
    res.json({
      success: true,
      data: { analytics: newAnalytics }
    });
    return;
  }

  res.json({
    success: true,
    data: { analytics }
  });
}));

// @desc    Get analytics history
// @route   GET /api/hr/analytics/history
// @access  Private (HR only)
router.get('/analytics/history', asyncHandler(async (req, res) => {
  const { period, limit } = req.query;

  const history = await Analytics.getHistory(req.user.company, period || 'monthly', parseInt(limit) || 12);

  res.json({
    success: true,
    data: { history }
  });
}));

// @desc    Generate analytics report
// @route   POST /api/hr/analytics/generate
// @access  Private (HR only)
router.post('/analytics/generate', asyncHandler(async (req, res) => {
  const { period, date } = req.body;

  const analytics = await Analytics.generateForPeriod(
    req.user.company, 
    period || 'monthly', 
    date ? new Date(date) : new Date()
  );

  res.json({
    success: true,
    message: 'Analytics generated successfully',
    data: { analytics }
  });
}));

// @desc    Get department statistics
// @route   GET /api/hr/departments
// @access  Private (HR only)
router.get('/departments', asyncHandler(async (req, res) => {
  const company = req.user.company;

  // Get all departments in the company
  const departments = await User.aggregate([
    { $match: { company, isActive: true } },
    {
      $group: {
        _id: '$department',
        userCount: { $sum: 1 },
        avgScore: { $avg: '$promiseScore' },
        totalPromises: { $sum: { $add: ['$activePromises', '$fulfilledPromises', '$brokenPromises'] } },
        totalStaked: { $sum: '$totalStaked' }
      }
    },
    {
      $project: {
        department: '$_id',
        userCount: 1,
        avgScore: { $round: ['$avgScore', 1] },
        totalPromises: 1,
        totalStaked: 1,
        _id: 0
      }
    },
    { $sort: { avgScore: -1 } }
  ]);

  res.json({
    success: true,
    data: { departments }
  });
}));

// @desc    Get top performers
// @route   GET /api/hr/top-performers
// @access  Private (HR only)
router.get('/top-performers', asyncHandler(async (req, res) => {
  const { limit } = req.query;

  const topPerformers = await User.find({
    company: req.user.company,
    isActive: true
  })
    .sort({ promiseScore: -1 })
    .limit(parseInt(limit) || 10)
    .select('name email department promiseScore fulfilledPromises brokenPromises');

  res.json({
    success: true,
    data: { topPerformers }
  });
}));

// @desc    Get employees needing attention
// @route   GET /api/hr/at-risk
// @access  Private (HR only)
router.get('/at-risk', asyncHandler(async (req, res) => {
  const { threshold } = req.query;
  const scoreThreshold = parseInt(threshold) || 60;

  const atRiskEmployees = await User.find({
    company: req.user.company,
    isActive: true,
    promiseScore: { $lt: scoreThreshold }
  })
    .sort({ promiseScore: 1 })
    .select('name email department promiseScore brokenPromises activePromises');

  res.json({
    success: true,
    data: { atRiskEmployees }
  });
}));

// @desc    Export employee data
// @route   GET /api/hr/export/employees
// @access  Private (HR only)
router.get('/export/employees', asyncHandler(async (req, res) => {
  const { format } = req.query; // csv, pdf

  const employees = await User.find({
    company: req.user.company,
    isActive: true
  }).select('-__v');

  if (format === 'csv') {
    // Generate CSV
    const csvWriter = require('csv-writer').createObjectCsvWriter({
      path: 'temp/employees.csv',
      header: [
        { id: 'name', title: 'Name' },
        { id: 'email', title: 'Email' },
        { id: 'department', title: 'Department' },
        { id: 'role', title: 'Role' },
        { id: 'promiseScore', title: 'Promise Score' },
        { id: 'activePromises', title: 'Active Promises' },
        { id: 'fulfilledPromises', title: 'Fulfilled Promises' },
        { id: 'brokenPromises', title: 'Broken Promises' },
        { id: 'totalStaked', title: 'Total Staked' },
        { id: 'promBalance', title: 'PROM Balance' },
        { id: 'lastActive', title: 'Last Active' }
      ]
    });

    await csvWriter.writeRecords(employees);
    
    res.download('temp/employees.csv', 'employees.csv');
  } else {
    // Return JSON data for PDF generation or other formats
    res.json({
      success: true,
      data: { employees }
    });
  }
}));

// @desc    Export promise data
// @route   GET /api/hr/export/promises
// @access  Private (HR only)
router.get('/export/promises', asyncHandler(async (req, res) => {
  const { format, startDate, endDate } = req.query;

  // Build date filter
  const dateFilter = {};
  if (startDate) dateFilter.$gte = new Date(startDate);
  if (endDate) dateFilter.$lte = new Date(endDate);

  const filterQuery = {
    creatorEmail: { $regex: `@${req.user.company}.*$`, $options: 'i' }
  };

  if (Object.keys(dateFilter).length > 0) {
    filterQuery.createdAt = dateFilter;
  }

  const promises = await Promise.find(filterQuery)
    .populate('creator', 'name email department')
    .sort({ createdAt: -1 });

  if (format === 'csv') {
    // Generate CSV
    const csvWriter = require('csv-writer').createObjectCsvWriter({
      path: 'temp/promises.csv',
      header: [
        { id: 'title', title: 'Title' },
        { id: 'creator.name', title: 'Creator' },
        { id: 'creator.email', title: 'Email' },
        { id: 'creator.department', title: 'Department' },
        { id: 'category', title: 'Category' },
        { id: 'status', title: 'Status' },
        { id: 'stake', title: 'Stake' },
        { id: 'deadline', title: 'Deadline' },
        { id: 'createdAt', title: 'Created At' },
        { id: 'completedAt', title: 'Completed At' }
      ]
    });

    await csvWriter.writeRecords(promises);
    
    res.download('temp/promises.csv', 'promises.csv');
  } else {
    // Return JSON data
    res.json({
      success: true,
      data: { promises }
    });
  }
}));

// @desc    Update company settings
// @route   PUT /api/hr/company/settings
// @access  Private (HR only)
router.put('/company/settings', asyncHandler(async (req, res) => {
  const company = await Company.findOne({ name: req.user.company });
  
  if (!company) {
    throw new NotFoundError('Company not found');
  }

  // Update settings
  if (req.body.settings) {
    company.settings = { ...company.settings, ...req.body.settings };
  }

  await company.save();

  res.json({
    success: true,
    message: 'Company settings updated successfully',
    data: { company }
  });
}));

// @desc    Get company settings
// @route   GET /api/hr/company/settings
// @access  Private (HR only)
router.get('/company/settings', asyncHandler(async (req, res) => {
  const company = await Company.findOne({ name: req.user.company });
  
  if (!company) {
    throw new NotFoundError('Company not found');
  }

  res.json({
    success: true,
    data: { company }
  });
}));

module.exports = router;
