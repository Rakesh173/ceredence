const mongoose = require('mongoose');

const promiseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Promise title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Promise description is required'],
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['Technical', 'Non-Technical'],
    default: 'Technical'
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Creator is required']
  },
  creatorEmail: {
    type: String,
    required: [true, 'Creator email is required']
  },
  creatorWalletAddress: {
    type: String,
    required: [true, 'Creator wallet address is required']
  },
  deadline: {
    type: Date,
    required: [true, 'Deadline is required'],
    validate: {
      validator: function(value) {
        return value > new Date();
      },
      message: 'Deadline must be in the future'
    }
  },
  stake: {
    type: Number,
    required: [true, 'Stake amount is required'],
    min: [10, 'Minimum stake is 10 PROM'],
    max: [1000, 'Maximum stake is 1000 PROM']
  },
  status: {
    type: String,
    enum: ['active', 'fulfilled', 'broken', 'overdue'],
    default: 'active'
  },
  blockchainTxId: {
    type: String,
    trim: true
  },
  blockchainBlockHeight: {
    type: Number
  },
  completedAt: {
    type: Date
  },
  scoreImpact: {
    type: Number,
    default: 0
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationNotes: {
    type: String,
    trim: true,
    maxlength: [500, 'Verification notes cannot exceed 500 characters']
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [30, 'Tag cannot exceed 30 characters']
  }],
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  estimatedHours: {
    type: Number,
    min: [0, 'Estimated hours cannot be negative']
  },
  actualHours: {
    type: Number,
    min: [0, 'Actual hours cannot be negative']
  },
  attachments: [{
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    url: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: [500, 'Comment cannot exceed 500 characters']
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  milestones: [{
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    dueDate: Date,
    completed: {
      type: Boolean,
      default: false
    },
    completedAt: Date
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
promiseSchema.index({ creator: 1 });
promiseSchema.index({ status: 1 });
promiseSchema.index({ category: 1 });
promiseSchema.index({ deadline: 1 });
promiseSchema.index({ createdAt: -1 });
promiseSchema.index({ promiseScore: -1 });
promiseSchema.index({ blockchainTxId: 1 });

// Virtual for days until deadline
promiseSchema.virtual('daysUntilDeadline').get(function() {
  const now = new Date();
  const deadline = new Date(this.deadline);
  const diffTime = deadline - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for urgency level
promiseSchema.virtual('urgencyLevel').get(function() {
  if (this.status !== 'active') return 'none';
  
  const days = this.daysUntilDeadline;
  if (days < 0) return 'overdue';
  if (days <= 1) return 'critical';
  if (days <= 3) return 'high';
  if (days <= 7) return 'medium';
  return 'low';
});

// Virtual for completion percentage
promiseSchema.virtual('completionPercentage').get(function() {
  if (this.milestones.length === 0) return 0;
  const completed = this.milestones.filter(m => m.completed).length;
  return Math.round((completed / this.milestones.length) * 100);
});

// Pre-save middleware to update status based on deadline
promiseSchema.pre('save', function(next) {
  if (this.status === 'active' && this.deadline < new Date()) {
    this.status = 'overdue';
  }
  next();
});

// Method to mark as fulfilled
promiseSchema.methods.markFulfilled = function(scoreImpact = 0) {
  this.status = 'fulfilled';
  this.completedAt = new Date();
  this.scoreImpact = scoreImpact;
  return this.save();
};

// Method to mark as broken
promiseSchema.methods.markBroken = function(scoreImpact = 0) {
  this.status = 'broken';
  this.completedAt = new Date();
  this.scoreImpact = scoreImpact;
  return this.save();
};

// Method to add comment
promiseSchema.methods.addComment = function(userId, text) {
  this.comments.push({
    user: userId,
    text: text
  });
  return this.save();
};

// Method to add milestone
promiseSchema.methods.addMilestone = function(milestoneData) {
  this.milestones.push(milestoneData);
  return this.save();
};

// Method to complete milestone
promiseSchema.methods.completeMilestone = function(milestoneId) {
  const milestone = this.milestones.id(milestoneId);
  if (milestone) {
    milestone.completed = true;
    milestone.completedAt = new Date();
  }
  return this.save();
};

// Static method to find overdue promises
promiseSchema.statics.findOverdue = function() {
  return this.find({
    status: 'active',
    deadline: { $lt: new Date() }
  });
};

// Static method to find promises by user
promiseSchema.statics.findByUser = function(userId) {
  return this.find({ creator: userId }).sort({ createdAt: -1 });
};

// Static method to find active promises
promiseSchema.statics.findActive = function() {
  return this.find({ status: 'active' }).sort({ deadline: 1 });
};

// Static method to get promise statistics
promiseSchema.statics.getStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalStake: { $sum: '$stake' }
      }
    }
  ]);
};

// Static method to find promises by category
promiseSchema.statics.findByCategory = function(category) {
  return this.find({ category }).sort({ createdAt: -1 });
};

// Static method to search promises
promiseSchema.statics.search = function(query, filters = {}) {
  const searchQuery = {
    $or: [
      { title: { $regex: query, $options: 'i' } },
      { description: { $regex: query, $options: 'i' } },
      { tags: { $in: [new RegExp(query, 'i')] } }
    ],
    ...filters
  };
  
  return this.find(searchQuery).sort({ createdAt: -1 });
};

module.exports = mongoose.model('Promise', promiseSchema);
