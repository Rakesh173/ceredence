const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generate JWT token
const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// Generate refresh token
const generateRefreshToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d'
  });
};

// Verify JWT token
const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

// Verify refresh token
const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

// Authentication middleware
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token is required'
      });
    }

    const decoded = verifyToken(token);
    
    // Get user from database to ensure they still exist and are active
    const user = await User.findById(decoded.userId).select('-__v');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'User account is deactivated'
      });
    }

    // Update last active timestamp
    user.lastActive = new Date();
    await user.save();

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired'
      });
    }

    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Authentication error'
    });
  }
};

// HR authorization middleware
const requireHR = async (req, res, next) => {
  try {
    if (!req.user.isHR) {
      return res.status(403).json({
        success: false,
        message: 'HR access required'
      });
    }
    next();
  } catch (error) {
    console.error('HR middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Authorization error'
    });
  }
};

// Company authorization middleware
const requireSameCompany = async (req, res, next) => {
  try {
    const targetCompany = req.params.company || req.body.company;
    
    if (targetCompany && req.user.company !== targetCompany) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Different company'
      });
    }
    next();
  } catch (error) {
    console.error('Company middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Authorization error'
    });
  }
};

// Optional authentication middleware (for public endpoints that can benefit from user context)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.userId).select('-__v');
      
      if (user && user.isActive) {
        req.user = user;
      }
    }
    
    next();
  } catch (error) {
    // Continue without authentication for optional auth
    next();
  }
};

// Rate limiting for authentication endpoints
const authRateLimit = (req, res, next) => {
  // This would typically be implemented with express-rate-limit
  // For now, we'll just pass through
  next();
};

// Validate email format
const validateEmail = (email) => {
  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
  return emailRegex.test(email);
};

// Validate wallet address format (Stacks, Bitcoin, Bitcoin Testnet)
const validateWalletAddress = (address) => {
  // Support multiple wallet address formats
  const walletRegex = /^([SM][0-9A-Z]{38}|[13][a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[a-z0-9]{39,59}|tb1[a-z0-9]{39,59})$/;
  return walletRegex.test(address);
};

// Generate secure random string for access codes
const generateAccessCode = (length = 6) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Check if user can access resource
const canAccessResource = (user, resource) => {
  // Check if user is the owner
  if (resource.creator && resource.creator.toString() === user._id.toString()) {
    return true;
  }
  
  // Check if user is HR and in same company
  if (user.isHR && resource.creatorEmail && resource.creatorEmail.includes('@')) {
    const resourceDomain = resource.creatorEmail.split('@')[1];
    const userDomain = user.email.split('@')[1];
    return resourceDomain === userDomain;
  }
  
  return false;
};

module.exports = {
  generateToken,
  generateRefreshToken,
  verifyToken,
  verifyRefreshToken,
  authenticateToken,
  requireHR,
  requireSameCompany,
  optionalAuth,
  authRateLimit,
  validateEmail,
  validateWalletAddress,
  generateAccessCode,
  canAccessResource
};
