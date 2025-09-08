const express = require('express');
const Promise = require('../models/Promise');
const { asyncHandler, NotFoundError } = require('../middleware/errorHandler');

const router = express.Router();

// @desc    Get available categories
// @route   GET /api/categories
// @access  Public
router.get('/categories', asyncHandler(async (req, res) => {
  const categories = [
    { id: "Technical", name: "Technical" },
    { id: "Non-Technical", name: "Non-Technical" },
    { id: "Project Management", name: "Project Management" },
    { id: "Communication", name: "Communication" },
    { id: "Learning", name: "Learning & Development" },
    { id: "Process Improvement", name: "Process Improvement" },
    { id: "Client Relations", name: "Client Relations" },
    { id: "Team Building", name: "Team Building" },
    { id: "Innovation", name: "Innovation" },
    { id: "Quality Assurance", name: "Quality Assurance" }
  ];

  res.json({
    success: true,
    data: { categories }
  });
}));

// @desc    Get available priority levels
// @route   GET /api/priorities
// @access  Public
router.get('/priorities', asyncHandler(async (req, res) => {
  const priorities = [
    { id: "low", name: "Low", color: "#10B981" },
    { id: "medium", name: "Medium", color: "#F59E0B" },
    { id: "high", name: "High", color: "#EF4444" },
    { id: "urgent", name: "Urgent", color: "#DC2626" }
  ];

  res.json({
    success: true,
    data: { priorities }
  });
}));

// @desc    Get available status options
// @route   GET /api/statuses
// @access  Public
router.get('/statuses', asyncHandler(async (req, res) => {
  const statuses = [
    { id: "active", name: "Active", color: "#3B82F6" },
    { id: "fulfilled", name: "Fulfilled", color: "#10B981" },
    { id: "broken", name: "Broken", color: "#EF4444" },
    { id: "overdue", name: "Overdue", color: "#F59E0B" }
  ];

  res.json({
    success: true,
    data: { statuses }
  });
}));

// @desc    Get system configuration
// @route   GET /api/config
// @access  Public
router.get('/config', asyncHandler(async (req, res) => {
  const config = {
    minStake: 10,
    maxStake: 1000,
    defaultStake: 50,
    scorePerStake: 0.1, // 1 point per 10 PROM
    penaltyPerStake: 0.2, // -1 point per 5 PROM
    maxPromiseDuration: 365, // days
    minPromiseDuration: 1 // days
  };

  res.json({
    success: true,
    data: { config }
  });
}));

// @desc    Get promise by ID (public view)
// @route   GET /api/promises/:id/view
// @access  Public
router.get('/promises/:id/view', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const promise = await Promise.findById(id).populate('creator', 'name email');
  
  if (!promise) {
    throw new NotFoundError('Promise not found');
  }

  // Return promise data without sensitive information
  res.json({
    success: true,
    data: { 
      promise: {
        _id: promise._id,
        title: promise.title,
        description: promise.description,
        category: promise.category,
        deadline: promise.deadline,
        stake: promise.stake,
        status: promise.status,
        createdAt: promise.createdAt,
        completedAt: promise.completedAt,
        scoreImpact: promise.scoreImpact,
        creator: promise.creator
      }
    }
  });
}));


module.exports = router;
