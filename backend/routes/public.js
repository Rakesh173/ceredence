const express = require('express');
const Promise = require('../models/Promise');
const { asyncHandler, NotFoundError } = require('../middleware/errorHandler');

const router = express.Router();

// @desc    Get promise by ID (public view)
// @route   GET /api/public/promises/:id
// @access  Public
router.get('/promises/:id', asyncHandler(async (req, res) => {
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
