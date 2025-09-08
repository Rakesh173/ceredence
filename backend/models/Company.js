const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Company name is required'],
    unique: true,
    trim: true,
    maxlength: [100, 'Company name cannot exceed 100 characters']
  },
  domain: {
    type: String,
    trim: true,
    lowercase: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  industry: {
    type: String,
    trim: true,
    maxlength: [50, 'Industry cannot exceed 50 characters']
  },
  size: {
    type: String,
    enum: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'],
    default: '1-10'
  },
  hrAccessCode: {
    type: String,
    required: [true, 'HR access code is required'],
    unique: true,
    trim: true
  },
  settings: {
    defaultStakeAmount: {
      type: Number,
      default: 50,
      min: [10, 'Default stake amount must be at least 10'],
      max: [500, 'Default stake amount cannot exceed 500']
    },
    maxStakeAmount: {
      type: Number,
      default: 1000,
      min: [100, 'Max stake amount must be at least 100'],
      max: [5000, 'Max stake amount cannot exceed 5000']
    },
    allowCustomStakes: {
      type: Boolean,
      default: true
    },
    requireApproval: {
      type: Boolean,
      default: false
    },
    scoreCalculationMethod: {
      type: String,
      enum: ['linear', 'exponential', 'custom'],
      default: 'linear'
    },
    notificationSettings: {
      emailNotifications: {
        type: Boolean,
        default: true
      },
      deadlineReminders: {
        type: Boolean,
        default: true
      },
      reminderDays: {
        type: [Number],
        default: [1, 3, 7]
      }
    }
  },
  departments: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'premium', 'enterprise'],
      default: 'free'
    },
    startDate: {
      type: Date,
      default: Date.now
    },
    endDate: Date,
    maxUsers: {
      type: Number,
      default: 10
    },
    features: [{
      type: String,
      enum: ['analytics', 'export', 'custom_branding', 'api_access', 'priority_support']
    }]
  },
  statistics: {
    totalUsers: {
      type: Number,
      default: 0
    },
    totalPromises: {
      type: Number,
      default: 0
    },
    avgPromiseScore: {
      type: Number,
      default: 0
    },
    totalStaked: {
      type: Number,
      default: 0
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
// Note: name and hrAccessCode already have unique: true, so no need for explicit indexes
companySchema.index({ domain: 1 });
companySchema.index({ isActive: 1 });

// Virtual for active users count
companySchema.virtual('activeUsersCount').get(function() {
  return this.statistics.totalUsers;
});

// Virtual for completion rate
companySchema.virtual('completionRate').get(function() {
  // This would be calculated from actual promise data
  return 0;
});

// Method to update statistics
companySchema.methods.updateStatistics = async function() {
  const User = mongoose.model('User');
  const Promise = mongoose.model('Promise');
  
  const userCount = await User.countDocuments({ 
    company: this.name, 
    isActive: true 
  });
  
  const promiseCount = await Promise.countDocuments({
    creatorEmail: { $regex: `@${this.domain || '.*'}$`, $options: 'i' }
  });
  
  const avgScore = await User.aggregate([
    { $match: { company: this.name, isActive: true } },
    { $group: { _id: null, avgScore: { $avg: '$promiseScore' } } }
  ]);
  
  const totalStaked = await Promise.aggregate([
    { $match: { creatorEmail: { $regex: `@${this.domain || '.*'}$`, $options: 'i' } } },
    { $group: { _id: null, total: { $sum: '$stake' } } }
  ]);
  
  this.statistics = {
    totalUsers: userCount,
    totalPromises: promiseCount,
    avgPromiseScore: avgScore.length > 0 ? Math.round(avgScore[0].avgScore) : 0,
    totalStaked: totalStaked.length > 0 ? totalStaked[0].total : 0,
    lastUpdated: new Date()
  };
  
  return this.save();
};

// Method to add department
companySchema.methods.addDepartment = function(departmentData) {
  this.departments.push(departmentData);
  return this.save();
};

// Method to update department
companySchema.methods.updateDepartment = function(departmentId, updateData) {
  const department = this.departments.id(departmentId);
  if (department) {
    Object.assign(department, updateData);
  }
  return this.save();
};

// Method to remove department
companySchema.methods.removeDepartment = function(departmentId) {
  this.departments.pull(departmentId);
  return this.save();
};

// Static method to find by domain
companySchema.statics.findByDomain = function(domain) {
  return this.findOne({ domain: domain.toLowerCase() });
};

// Static method to find by HR access code
companySchema.statics.findByHRAccessCode = function(code) {
  return this.findOne({ hrAccessCode: code, isActive: true });
};

// Static method to get company statistics
companySchema.statics.getCompanyStats = function() {
  return this.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: null,
        totalCompanies: { $sum: 1 },
        totalUsers: { $sum: '$statistics.totalUsers' },
        totalPromises: { $sum: '$statistics.totalPromises' },
        avgScore: { $avg: '$statistics.avgPromiseScore' }
      }
    }
  ]);
};

// Pre-save middleware to generate HR access code if not provided
companySchema.pre('save', function(next) {
  if (!this.hrAccessCode) {
    this.hrAccessCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  }
  next();
});

module.exports = mongoose.model('Company', companySchema);
