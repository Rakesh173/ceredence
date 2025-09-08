const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  walletAddress: {
    type: String,
    required: [true, 'Wallet address is required'],
    unique: true,
    trim: true
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  company: {
    type: String,
    required: [true, 'Company is required'],
    trim: true,
    maxlength: [100, 'Company name cannot exceed 100 characters']
  },
  department: {
    type: String,
    trim: true,
    maxlength: [50, 'Department name cannot exceed 50 characters']
  },
  role: {
    type: String,
    required: [true, 'Role is required'],
    enum: ['Technical', 'Non-Technical'],
    default: 'Technical'
  },
  bio: {
    type: String,
    trim: true,
    maxlength: [500, 'Bio cannot exceed 500 characters']
  },
  promiseScore: {
    type: Number,
    default: 50,
    min: [0, 'Promise score cannot be negative'],
    max: [100, 'Promise score cannot exceed 100']
  },
  promBalance: {
    type: Number,
    default: 100,
    min: [0, 'PROM balance cannot be negative']
  },
  totalStaked: {
    type: Number,
    default: 0,
    min: [0, 'Total staked cannot be negative']
  },
  activePromises: {
    type: Number,
    default: 0,
    min: [0, 'Active promises cannot be negative']
  },
  fulfilledPromises: {
    type: Number,
    default: 0,
    min: [0, 'Fulfilled promises cannot be negative']
  },
  brokenPromises: {
    type: Number,
    default: 0,
    min: [0, 'Broken promises cannot be negative']
  },
  avgCompletionTime: {
    type: Number,
    default: 0,
    min: [0, 'Average completion time cannot be negative']
  },
  isHR: {
    type: Boolean,
    default: false
  },
  hrAccessCode: {
    type: String,
    trim: true
  },
  hrCompany: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastActive: {
    type: Date,
    default: Date.now
  },
  profileCompleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
// Note: email and walletAddress already have unique: true, so no need for explicit indexes
userSchema.index({ company: 1 });
userSchema.index({ department: 1 });
userSchema.index({ promiseScore: -1 });
userSchema.index({ isHR: 1 });

// Virtual for success rate
userSchema.virtual('successRate').get(function() {
  const total = this.fulfilledPromises + this.brokenPromises;
  return total > 0 ? Math.round((this.fulfilledPromises / total) * 100) : 0;
});

// Virtual for score trend
userSchema.virtual('scoreTrend').get(function() {
  // This would be calculated based on recent promise performance
  // For now, return a default value
  return 'stable';
});

// Pre-save middleware to update lastActive
userSchema.pre('save', function(next) {
  this.lastActive = new Date();
  next();
});

// Method to update promise score
userSchema.methods.updatePromiseScore = function(scoreChange) {
  this.promiseScore = Math.max(0, Math.min(100, this.promiseScore + scoreChange));
  return this.save();
};

// Method to update PROM balance
userSchema.methods.updatePromBalance = function(amount) {
  this.promBalance = Math.max(0, this.promBalance + amount);
  return this.save();
};

// Method to update promise statistics
userSchema.methods.updatePromiseStats = function(type, amount = 0) {
  switch (type) {
    case 'active':
      this.activePromises += 1;
      this.totalStaked += amount;
      break;
    case 'fulfilled':
      this.activePromises = Math.max(0, this.activePromises - 1);
      this.fulfilledPromises += 1;
      this.totalStaked = Math.max(0, this.totalStaked - amount);
      break;
    case 'broken':
      this.activePromises = Math.max(0, this.activePromises - 1);
      this.brokenPromises += 1;
      this.totalStaked = Math.max(0, this.totalStaked - amount);
      break;
  }
  return this.save();
};

// Static method to find users by company
userSchema.statics.findByCompany = function(company) {
  return this.find({ company, isActive: true }).sort({ promiseScore: -1 });
};

// Static method to find HR users
userSchema.statics.findHRUsers = function() {
  return this.find({ isHR: true, isActive: true });
};

// Static method to get top performers
userSchema.statics.getTopPerformers = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ promiseScore: -1 })
    .limit(limit);
};

module.exports = mongoose.model('User', userSchema);
