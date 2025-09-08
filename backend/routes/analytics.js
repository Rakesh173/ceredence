const express = require('express');
const Analytics = require('../models/Analytics');
const User = require('../models/User');
const Promise = require('../models/Promise');
const { authenticateToken, requireHR } = require('../middleware/auth');
const { validate, analyticsQuerySchema, paginationSchema } = require('../middleware/validation');
const { asyncHandler, NotFoundError, ForbiddenError } = require('../middleware/errorHandler');

const router = express.Router();

// @desc    Get analytics overview
// @route   GET /api/analytics/overview
// @access  Private
router.get('/overview', asyncHandler(async (req, res) => {
  const company = req.user.company;

  // Get latest analytics
  const analytics = await Analytics.getLatest(company, 'monthly');

  if (!analytics) {
    // Generate initial analytics
    const newAnalytics = await Analytics.generateForPeriod(company, 'monthly');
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
// @route   GET /api/analytics/history
// @access  Private
router.get('/history', validate(analyticsQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const { period, startDate, endDate, limit } = req.query;
  const company = req.user.company;

  let history;

  if (startDate && endDate) {
    // Get analytics for specific date range
    history = await Analytics.find({
      company,
      period: period || 'monthly',
      date: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    }).sort({ date: -1 });
  } else {
    // Get recent history
    history = await Analytics.getHistory(company, period || 'monthly', parseInt(limit) || 12);
  }

  res.json({
    success: true,
    data: { history }
  });
}));

// @desc    Get performance trends
// @route   GET /api/analytics/trends
// @access  Private
router.get('/trends', validate(analyticsQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const { period, startDate, endDate } = req.query;
  const company = req.user.company;

  // Build date filter
  const dateFilter = {};
  if (startDate) dateFilter.$gte = new Date(startDate);
  if (endDate) dateFilter.$lte = new Date(endDate);

  const filterQuery = {
    company,
    period: period || 'monthly'
  };

  if (Object.keys(dateFilter).length > 0) {
    filterQuery.date = dateFilter;
  }

  const trends = await Analytics.find(filterQuery)
    .sort({ date: 1 })
    .select('date metrics.avgPromiseScore metrics.completionRate metrics.totalUsers metrics.totalPromises');

  // Calculate trend indicators
  const trendData = trends.map((item, index) => {
    const prevItem = index > 0 ? trends[index - 1] : null;
    
    return {
      date: item.date,
      avgScore: item.metrics.avgPromiseScore,
      completionRate: item.metrics.completionRate,
      totalUsers: item.metrics.totalUsers,
      totalPromises: item.metrics.totalPromises,
      scoreChange: prevItem ? item.metrics.avgPromiseScore - prevItem.metrics.avgPromiseScore : 0,
      userGrowth: prevItem ? item.metrics.totalUsers - prevItem.metrics.totalUsers : 0,
      promiseGrowth: prevItem ? item.metrics.totalPromises - prevItem.metrics.totalPromises : 0
    };
  });

  res.json({
    success: true,
    data: { trends: trendData }
  });
}));

// @desc    Get department analytics
// @route   GET /api/analytics/departments
// @access  Private
router.get('/departments', asyncHandler(async (req, res) => {
  const company = req.user.company;

  // Get department statistics
  const departmentStats = await User.aggregate([
    { $match: { company, isActive: true } },
    {
      $group: {
        _id: '$department',
        userCount: { $sum: 1 },
        avgScore: { $avg: '$promiseScore' },
        totalPromises: { $sum: { $add: ['$activePromises', '$fulfilledPromises', '$brokenPromises'] } },
        activePromises: { $sum: '$activePromises' },
        fulfilledPromises: { $sum: '$fulfilledPromises' },
        brokenPromises: { $sum: '$brokenPromises' },
        totalStaked: { $sum: '$totalStaked' }
      }
    },
    {
      $project: {
        department: '$_id',
        userCount: 1,
        avgScore: { $round: ['$avgScore', 1] },
        totalPromises: 1,
        activePromises: 1,
        fulfilledPromises: 1,
        brokenPromises: 1,
        totalStaked: 1,
        completionRate: {
          $round: [
            {
              $cond: [
                { $gt: ['$totalPromises', 0] },
                { $multiply: [{ $divide: ['$fulfilledPromises', '$totalPromises'] }, 100] },
                0
              ]
            },
            1
          ]
        },
        _id: 0
      }
    },
    { $sort: { avgScore: -1 } }
  ]);

  res.json({
    success: true,
    data: { departments: departmentStats }
  });
}));

// @desc    Get category analytics
// @route   GET /api/analytics/categories
// @access  Private
router.get('/categories', asyncHandler(async (req, res) => {
  const company = req.user.company;

  // Get category statistics
  const categoryStats = await Promise.aggregate([
    {
      $lookup: {
        from: 'users',
        localField: 'creator',
        foreignField: '_id',
        as: 'creatorInfo'
      }
    },
    { $unwind: '$creatorInfo' },
    { $match: { 'creatorInfo.company': company } },
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        avgStake: { $avg: '$stake' },
        totalStaked: { $sum: '$stake' },
        fulfilled: { $sum: { $cond: [{ $eq: ['$status', 'fulfilled'] }, 1, 0] } },
        broken: { $sum: { $cond: [{ $eq: ['$status', 'broken'] }, 1, 0] } },
        active: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        overdue: { $sum: { $cond: [{ $eq: ['$status', 'overdue'] }, 1, 0] } }
      }
    },
    {
      $project: {
        category: '$_id',
        count: 1,
        avgStake: { $round: ['$avgStake', 1] },
        totalStaked: 1,
        fulfilled: 1,
        broken: 1,
        active: 1,
        overdue: 1,
        completionRate: {
          $round: [
            {
              $cond: [
                { $gt: [{ $add: ['$fulfilled', '$broken'] }, 0] },
                { $multiply: [{ $divide: ['$fulfilled', { $add: ['$fulfilled', '$broken'] }] }, 100] },
                0
              ]
            },
            1
          ]
        },
        _id: 0
      }
    },
    { $sort: { count: -1 } }
  ]);

  res.json({
    success: true,
    data: { categories: categoryStats }
  });
}));

// @desc    Get top performers
// @route   GET /api/analytics/top-performers
// @access  Private
router.get('/top-performers', validate(paginationSchema, 'query'), asyncHandler(async (req, res) => {
  const { page, limit, period } = req.query;
  const skip = (page - 1) * limit;
  const company = req.user.company;

  // Get top performers
  const topPerformers = await User.find({
    company,
    isActive: true
  })
    .sort({ promiseScore: -1 })
    .skip(skip)
    .limit(limit)
    .select('name email department promiseScore fulfilledPromises brokenPromises totalStaked');

  const total = await User.countDocuments({ company, isActive: true });

  res.json({
    success: true,
    data: {
      topPerformers,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// @desc    Get at-risk employees
// @route   GET /api/analytics/at-risk
// @access  Private
router.get('/at-risk', asyncHandler(async (req, res) => {
  const { threshold } = req.query;
  const scoreThreshold = parseInt(threshold) || 60;
  const company = req.user.company;

  const atRiskEmployees = await User.find({
    company,
    isActive: true,
    promiseScore: { $lt: scoreThreshold }
  })
    .sort({ promiseScore: 1 })
    .select('name email department promiseScore brokenPromises activePromises lastActive');

  // Add risk indicators
  const atRiskWithIndicators = atRiskEmployees.map(employee => {
    const indicators = [];
    
    if (employee.promiseScore < 50) {
      indicators.push('Very low promise score');
    }
    
    if (employee.brokenPromises > 3) {
      indicators.push('High number of broken promises');
    }
    
    if (employee.activePromises > 5) {
      indicators.push('Too many active promises');
    }
    
    const daysSinceActive = Math.floor((new Date() - employee.lastActive) / (1000 * 60 * 60 * 24));
    if (daysSinceActive > 30) {
      indicators.push('Inactive for extended period');
    }

    return {
      ...employee.toObject(),
      riskIndicators: indicators,
      riskLevel: indicators.length > 2 ? 'high' : indicators.length > 0 ? 'medium' : 'low'
    };
  });

  res.json({
    success: true,
    data: { atRiskEmployees: atRiskWithIndicators }
  });
}));

// @desc    Get predictive analytics
// @route   GET /api/analytics/predictions
// @access  Private
router.get('/predictions', asyncHandler(async (req, res) => {
  const company = req.user.company;

  // Get historical data for predictions
  const historicalData = await Analytics.find({
    company,
    period: 'monthly'
  })
    .sort({ date: -1 })
    .limit(12)
    .select('date metrics.avgPromiseScore metrics.completionRate metrics.totalUsers');

  if (historicalData.length < 3) {
    return res.json({
      success: true,
      data: {
        predictions: [],
        message: 'Insufficient data for predictions'
      }
    });
  }

  // Simple linear regression for predictions
  const scores = historicalData.map(d => d.metrics.avgPromiseScore).reverse();
  const completionRates = historicalData.map(d => d.metrics.completionRate).reverse();
  
  // Calculate trend
  const scoreTrend = calculateTrend(scores);
  const completionTrend = calculateTrend(completionRates);

  // Generate predictions for next 6 months
  const predictions = [];
  const lastScore = scores[scores.length - 1];
  const lastCompletion = completionRates[completionRates.length - 1];

  for (let i = 1; i <= 6; i++) {
    const predictedScore = Math.max(0, Math.min(100, lastScore + (scoreTrend * i)));
    const predictedCompletion = Math.max(0, Math.min(100, lastCompletion + (completionTrend * i)));
    
    predictions.push({
      month: i,
      predictedScore: Math.round(predictedScore),
      predictedCompletion: Math.round(predictedCompletion),
      confidence: Math.max(50, 100 - (i * 10)) // Decreasing confidence over time
    });
  }

  res.json({
    success: true,
    data: {
      predictions,
      trends: {
        scoreTrend: scoreTrend > 0 ? 'up' : scoreTrend < 0 ? 'down' : 'stable',
        completionTrend: completionTrend > 0 ? 'up' : completionTrend < 0 ? 'down' : 'stable'
      }
    }
  });
}));

// @desc    Generate custom analytics report
// @route   POST /api/analytics/generate-report
// @access  Private
router.post('/generate-report', asyncHandler(async (req, res) => {
  const { period, startDate, endDate, includeDepartments, includeCategories } = req.body;
  const company = req.user.company;

  // Generate analytics for the specified period
  const analytics = await Analytics.generateForPeriod(
    company,
    period || 'monthly',
    startDate ? new Date(startDate) : new Date()
  );

  let reportData = {
    company,
    period,
    generatedAt: new Date(),
    analytics: analytics.metrics
  };

  // Add department breakdown if requested
  if (includeDepartments) {
    const departmentStats = await User.aggregate([
      { $match: { company, isActive: true } },
      {
        $group: {
          _id: '$department',
          userCount: { $sum: 1 },
          avgScore: { $avg: '$promiseScore' },
          totalPromises: { $sum: { $add: ['$activePromises', '$fulfilledPromises', '$brokenPromises'] } }
        }
      }
    ]);
    reportData.departments = departmentStats;
  }

  // Add category breakdown if requested
  if (includeCategories) {
    const categoryStats = await Promise.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'creator',
          foreignField: '_id',
          as: 'creatorInfo'
        }
      },
      { $unwind: '$creatorInfo' },
      { $match: { 'creatorInfo.company': company } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          avgStake: { $avg: '$stake' },
          completionRate: {
            $avg: {
              $cond: [{ $eq: ['$status', 'fulfilled'] }, 100, 0]
            }
          }
        }
      }
    ]);
    reportData.categories = categoryStats;
  }

  res.json({
    success: true,
    message: 'Analytics report generated successfully',
    data: { report: reportData }
  });
}));

// Helper function to calculate trend
function calculateTrend(data) {
  if (data.length < 2) return 0;
  
  const n = data.length;
  const sumX = (n * (n - 1)) / 2;
  const sumY = data.reduce((sum, val) => sum + val, 0);
  const sumXY = data.reduce((sum, val, index) => sum + (index * val), 0);
  const sumXX = (n * (n - 1) * (2 * n - 1)) / 6;
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  return slope;
}

module.exports = router;
