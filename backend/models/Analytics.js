const mongoose = require('mongoose');

const analyticsSchema = new mongoose.Schema({
  company: {
    type: String,
    required: [true, 'Company is required']
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
    default: Date.now
  },
  period: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'quarterly', 'yearly'],
    required: [true, 'Period is required']
  },
  metrics: {
    // User metrics
    totalUsers: {
      type: Number,
      default: 0
    },
    activeUsers: {
      type: Number,
      default: 0
    },
    newUsers: {
      type: Number,
      default: 0
    },
    
    // Promise metrics
    totalPromises: {
      type: Number,
      default: 0
    },
    activePromises: {
      type: Number,
      default: 0
    },
    fulfilledPromises: {
      type: Number,
      default: 0
    },
    brokenPromises: {
      type: Number,
      default: 0
    },
    overduePromises: {
      type: Number,
      default: 0
    },
    
    // Performance metrics
    avgPromiseScore: {
      type: Number,
      default: 0
    },
    completionRate: {
      type: Number,
      default: 0
    },
    avgCompletionTime: {
      type: Number,
      default: 0
    },
    
    // Financial metrics
    totalStaked: {
      type: Number,
      default: 0
    },
    totalReturned: {
      type: Number,
      default: 0
    },
    totalForfeited: {
      type: Number,
      default: 0
    },
    
    // Department breakdown
    departmentStats: [{
      department: {
        type: String,
        required: true
      },
      userCount: {
        type: Number,
        default: 0
      },
      avgScore: {
        type: Number,
        default: 0
      },
      totalPromises: {
        type: Number,
        default: 0
      },
      completionRate: {
        type: Number,
        default: 0
      }
    }],
    
    // Category breakdown
    categoryStats: [{
      category: {
        type: String,
        enum: ['Technical', 'Non-Technical'],
        required: true
      },
      count: {
        type: Number,
        default: 0
      },
      avgScore: {
        type: Number,
        default: 0
      },
      completionRate: {
        type: Number,
        default: 0
      }
    }],
    
    // Top performers
    topPerformers: [{
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      name: String,
      email: String,
      score: Number,
      promises: Number
    }],
    
    // Risk indicators
    riskUsers: [{
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      name: String,
      email: String,
      score: Number,
      issues: [String]
    }],
    
    // Trends
    scoreTrend: {
      type: String,
      enum: ['up', 'down', 'stable'],
      default: 'stable'
    },
    scoreChange: {
      type: Number,
      default: 0
    },
    userGrowthRate: {
      type: Number,
      default: 0
    },
    promiseGrowthRate: {
      type: Number,
      default: 0
    }
  },
  
  // Predictive analytics
  predictions: {
    nextMonthScore: {
      type: Number,
      default: 0
    },
    confidence: {
      type: Number,
      default: 0
    },
    riskFactors: [{
      factor: String,
      impact: {
        type: String,
        enum: ['low', 'medium', 'high']
      },
      description: String
    }],
    recommendations: [{
      type: {
        type: String,
        enum: ['training', 'support', 'recognition', 'process']
      },
      priority: {
        type: String,
        enum: ['low', 'medium', 'high']
      },
      description: String,
      expectedImpact: String
    }]
  },
  
  // Custom insights
  insights: [{
    type: {
      type: String,
      enum: ['positive', 'warning', 'critical', 'info']
    },
    title: String,
    description: String,
    recommendation: String,
    priority: {
      type: String,
      enum: ['low', 'medium', 'high']
    },
    affectedUsers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound index for efficient queries
analyticsSchema.index({ company: 1, date: -1, period: 1 });
analyticsSchema.index({ company: 1, period: 1 });
analyticsSchema.index({ date: -1 });

// Virtual for growth indicators
analyticsSchema.virtual('growthIndicators').get(function() {
  return {
    userGrowth: this.metrics.userGrowthRate,
    promiseGrowth: this.metrics.promiseGrowthRate,
    scoreTrend: this.metrics.scoreTrend,
    scoreChange: this.metrics.scoreChange
  };
});

// Virtual for health score
analyticsSchema.virtual('healthScore').get(function() {
  const completionRate = this.metrics.completionRate;
  const avgScore = this.metrics.avgPromiseScore;
  const overdueRate = this.metrics.totalPromises > 0 
    ? (this.metrics.overduePromises / this.metrics.totalPromises) * 100 
    : 0;
  
  // Calculate health score based on multiple factors
  const healthScore = Math.round(
    (completionRate * 0.4) + 
    (avgScore * 0.4) + 
    ((100 - overdueRate) * 0.2)
  );
  
  return Math.max(0, Math.min(100, healthScore));
});

// Method to calculate trends
analyticsSchema.methods.calculateTrends = async function(previousPeriod) {
  if (!previousPeriod) return;
  
  // Calculate score trend
  const scoreDiff = this.metrics.avgPromiseScore - previousPeriod.metrics.avgPromiseScore;
  this.metrics.scoreChange = scoreDiff;
  this.metrics.scoreTrend = scoreDiff > 2 ? 'up' : scoreDiff < -2 ? 'down' : 'stable';
  
  // Calculate growth rates
  if (previousPeriod.metrics.totalUsers > 0) {
    this.metrics.userGrowthRate = Math.round(
      ((this.metrics.totalUsers - previousPeriod.metrics.totalUsers) / 
       previousPeriod.metrics.totalUsers) * 100
    );
  }
  
  if (previousPeriod.metrics.totalPromises > 0) {
    this.metrics.promiseGrowthRate = Math.round(
      ((this.metrics.totalPromises - previousPeriod.metrics.totalPromises) / 
       previousPeriod.metrics.totalPromises) * 100
    );
  }
  
  return this.save();
};

// Method to generate insights
analyticsSchema.methods.generateInsights = function() {
  const insights = [];
  
  // High completion rate insight
  if (this.metrics.completionRate > 90) {
    insights.push({
      type: 'positive',
      title: 'Excellent Performance',
      description: `Team achieved ${this.metrics.completionRate}% completion rate`,
      recommendation: 'Consider recognizing top performers',
      priority: 'low'
    });
  }
  
  // Low completion rate warning
  if (this.metrics.completionRate < 70) {
    insights.push({
      type: 'warning',
      title: 'Completion Rate Below Target',
      description: `Current completion rate is ${this.metrics.completionRate}%`,
      recommendation: 'Review promise management processes and provide additional support',
      priority: 'high'
    });
  }
  
  // High overdue rate critical
  const overdueRate = this.metrics.totalPromises > 0 
    ? (this.metrics.overduePromises / this.metrics.totalPromises) * 100 
    : 0;
  
  if (overdueRate > 20) {
    insights.push({
      type: 'critical',
      title: 'High Overdue Rate',
      description: `${overdueRate.toFixed(1)}% of promises are overdue`,
      recommendation: 'Immediate intervention required - review deadline setting and workload',
      priority: 'high'
    });
  }
  
  // Score trend insights
  if (this.metrics.scoreTrend === 'down' && this.metrics.scoreChange < -5) {
    insights.push({
      type: 'warning',
      title: 'Declining Promise Scores',
      description: `Average score decreased by ${Math.abs(this.metrics.scoreChange)} points`,
      recommendation: 'Investigate causes and implement improvement measures',
      priority: 'medium'
    });
  }
  
  this.insights = insights;
  return this.save();
};

// Static method to get latest analytics for company
analyticsSchema.statics.getLatest = function(company, period = 'monthly') {
  return this.findOne({ company, period })
    .sort({ date: -1 });
};

// Static method to get analytics history
analyticsSchema.statics.getHistory = function(company, period = 'monthly', limit = 12) {
  return this.find({ company, period })
    .sort({ date: -1 })
    .limit(limit);
};

// Static method to generate analytics for period
analyticsSchema.statics.generateForPeriod = async function(company, period, date = new Date()) {
  const User = mongoose.model('User');
  const Promise = mongoose.model('Promise');
  
  // Calculate date range based on period
  let startDate, endDate;
  const now = new Date(date);
  
  switch (period) {
    case 'daily':
      startDate = new Date(now.setHours(0, 0, 0, 0));
      endDate = new Date(now.setHours(23, 59, 59, 999));
      break;
    case 'weekly':
      startDate = new Date(now.setDate(now.getDate() - now.getDay()));
      endDate = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);
      break;
    case 'monthly':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      break;
    case 'quarterly':
      const quarter = Math.floor(now.getMonth() / 3);
      startDate = new Date(now.getFullYear(), quarter * 3, 1);
      endDate = new Date(now.getFullYear(), (quarter + 1) * 3, 0);
      break;
    case 'yearly':
      startDate = new Date(now.getFullYear(), 0, 1);
      endDate = new Date(now.getFullYear(), 11, 31);
      break;
  }
  
  // Get company users
  const users = await User.find({ company, isActive: true });
  const userIds = users.map(u => u._id);
  
  // Get promises for the period
  const promises = await Promise.find({
    creator: { $in: userIds },
    createdAt: { $gte: startDate, $lte: endDate }
  });
  
  // Calculate metrics
  const metrics = {
    totalUsers: users.length,
    activeUsers: users.filter(u => u.lastActive >= startDate).length,
    newUsers: users.filter(u => u.createdAt >= startDate).length,
    totalPromises: promises.length,
    activePromises: promises.filter(p => p.status === 'active').length,
    fulfilledPromises: promises.filter(p => p.status === 'fulfilled').length,
    brokenPromises: promises.filter(p => p.status === 'broken').length,
    overduePromises: promises.filter(p => p.status === 'overdue').length,
    avgPromiseScore: users.length > 0 ? users.reduce((sum, u) => sum + u.promiseScore, 0) / users.length : 0,
    completionRate: promises.length > 0 ? (promises.filter(p => p.status === 'fulfilled').length / promises.length) * 100 : 0,
    totalStaked: promises.reduce((sum, p) => sum + p.stake, 0)
  };
  
  // Create analytics record
  const analytics = new this({
    company,
    date: endDate,
    period,
    metrics
  });
  
  return analytics.save();
};

module.exports = mongoose.model('Analytics', analyticsSchema);
