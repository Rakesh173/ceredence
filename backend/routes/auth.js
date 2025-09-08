const express = require('express');
const User = require('../models/User');
const Company = require('../models/Company');
const { 
  generateToken, 
  generateRefreshToken, 
  verifyRefreshToken,
  authenticateToken,
  validateEmail,
  validateWalletAddress,
  generateAccessCode
} = require('../middleware/auth');
const { 
  validate, 
  userRegistrationSchema, 
  hrLoginSchema 
} = require('../middleware/validation');
const { asyncHandler, BusinessLogicError } = require('../middleware/errorHandler');

const router = express.Router();

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
router.post('/register', validate(userRegistrationSchema), asyncHandler(async (req, res) => {
  const { email, walletAddress, name, company, department, role, bio } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({
    $or: [{ email }, { walletAddress }]
  });

  if (existingUser) {
    if (existingUser.email === email) {
      throw new BusinessLogicError('User with this email already exists');
    }
    if (existingUser.walletAddress === walletAddress) {
      throw new BusinessLogicError('User with this wallet address already exists');
    }
  }

  // Validate email and wallet address
  if (!validateEmail(email)) {
    throw new BusinessLogicError('Invalid email format');
  }

  if (!validateWalletAddress(walletAddress)) {
    throw new BusinessLogicError('Invalid wallet address format');
  }

  // Check if company exists, create if not
  let companyDoc = await Company.findOne({ name: company });
  if (!companyDoc) {
    companyDoc = new Company({
      name: company,
      hrAccessCode: generateAccessCode(8)
    });
    await companyDoc.save();
  }

  // Create user
  const user = new User({
    email,
    walletAddress,
    name,
    company,
    department,
    role,
    bio,
    profileCompleted: true
  });

  await user.save();

  // Generate tokens
  const token = generateToken({ userId: user._id, email: user.email });
  const refreshToken = generateRefreshToken({ userId: user._id, email: user.email });

  // Update company statistics
  await companyDoc.updateStatistics();

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        company: user.company,
        department: user.department,
        role: user.role,
        promiseScore: user.promiseScore,
        promBalance: user.promBalance,
        isHR: user.isHR,
        profileCompleted: user.profileCompleted
      },
      token,
      refreshToken
    }
  });
}));

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
router.post('/login', asyncHandler(async (req, res) => {
  const { email, walletAddress } = req.body;

  if (!email && !walletAddress) {
    throw new BusinessLogicError('Email or wallet address is required');
  }

  // Find user by email or wallet address
  const user = await User.findOne({
    $or: [
      email ? { email } : null,
      walletAddress ? { walletAddress } : null
    ].filter(Boolean)
  });

  if (!user) {
    throw new BusinessLogicError('User not found');
  }

  if (!user.isActive) {
    throw new BusinessLogicError('User account is deactivated');
  }

  // Update last active
  user.lastActive = new Date();
  await user.save();

  // Generate tokens
  const token = generateToken({ userId: user._id, email: user.email });
  const refreshToken = generateRefreshToken({ userId: user._id, email: user.email });

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        company: user.company,
        department: user.department,
        role: user.role,
        promiseScore: user.promiseScore,
        promBalance: user.promBalance,
        isHR: user.isHR,
        profileCompleted: user.profileCompleted
      },
      token,
      refreshToken
    }
  });
}));

// @desc    HR Login
// @route   POST /api/auth/hr-login
// @access  Public
router.post('/hr-login', validate(hrLoginSchema), asyncHandler(async (req, res) => {
  const { email, hrAccessCode, name, company, walletAddress } = req.body;
  
  // Debug logging
  console.log('🔍 HR Login Request Debug:');
  console.log('Request body:', req.body);
  console.log('HR Access Code received:', hrAccessCode);
  console.log('Type of hrAccessCode:', typeof hrAccessCode);
  
  // Simple HR access code validation (for demo purposes)
  const validHRAccessCodes = ['HR123456', 'HR789012', 'HR345678', 'HR901234', 'HR567890', 'HR123789'];
  
  console.log('Valid codes:', validHRAccessCodes);
  console.log('Code includes check:', validHRAccessCodes.includes(hrAccessCode));
  
  if (!validHRAccessCodes.includes(hrAccessCode)) {
    console.log('❌ Invalid HR access code:', hrAccessCode);
    throw new BusinessLogicError('Invalid HR access code');
  }
  
  console.log('✅ HR access code is valid:', hrAccessCode);

  // Find or create HR user (check by wallet address first, then email)
  let user = await User.findOne({ walletAddress });
  
  if (!user) {
    user = await User.findOne({ email });
  }
  
  if (!user) {
    // Create new HR user
    user = new User({
      email,
      walletAddress: walletAddress || `hr-${email}`, // Use provided wallet or generate one
      name,
      company,
      role: 'Non-Technical', // Default for HR
      isHR: true,
      hrAccessCode,
      hrCompany: company,
      profileCompleted: true
    });
    await user.save();
  } else {
    // Update existing user to HR
    user.isHR = true;
    user.hrAccessCode = hrAccessCode;
    user.hrCompany = company;
    user.lastActive = new Date();
    await user.save();
  }

  // Generate tokens
  const token = generateToken({ userId: user._id, email: user.email });
  const refreshToken = generateRefreshToken({ userId: user._id, email: user.email });

  res.json({
    success: true,
    message: 'HR login successful',
    data: {
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        company: user.company,
        department: user.department,
        role: user.role,
        promiseScore: user.promiseScore,
        promBalance: user.promBalance,
        isHR: user.isHR,
        profileCompleted: user.profileCompleted
      },
      token,
      refreshToken
    }
  });
}));

// @desc    Refresh token
// @route   POST /api/auth/refresh
// @access  Public
router.post('/refresh', asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw new BusinessLogicError('Refresh token is required');
  }

  try {
    const decoded = verifyRefreshToken(refreshToken);
    
    // Find user
    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      throw new BusinessLogicError('User not found or inactive');
    }

    // Generate new tokens
    const newToken = generateToken({ userId: user._id, email: user.email });
    const newRefreshToken = generateRefreshToken({ userId: user._id, email: user.email });

    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        token: newToken,
        refreshToken: newRefreshToken
      }
    });
  } catch (error) {
    throw new BusinessLogicError('Invalid refresh token');
  }
}));

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
router.get('/me', authenticateToken, asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: {
        id: req.user._id,
        email: req.user.email,
        name: req.user.name,
        company: req.user.company,
        department: req.user.department,
        role: req.user.role,
        bio: req.user.bio,
        promiseScore: req.user.promiseScore,
        promBalance: req.user.promBalance,
        totalStaked: req.user.totalStaked,
        activePromises: req.user.activePromises,
        fulfilledPromises: req.user.fulfilledPromises,
        brokenPromises: req.user.brokenPromises,
        avgCompletionTime: req.user.avgCompletionTime,
        isHR: req.user.isHR,
        profileCompleted: req.user.profileCompleted,
        lastActive: req.user.lastActive
      }
    }
  });
}));

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
router.post('/logout', asyncHandler(async (req, res) => {
  // In a stateless JWT system, logout is handled client-side
  // by removing the token from storage
  // Here we could implement token blacklisting if needed
  
  res.json({
    success: true,
    message: 'Logout successful'
  });
}));

// @desc    Check if email exists
// @route   GET /api/auth/check-email/:email
// @access  Public
router.get('/check-email/:email', asyncHandler(async (req, res) => {
  const { email } = req.params;

  if (!validateEmail(email)) {
    throw new BusinessLogicError('Invalid email format');
  }

  const user = await User.findOne({ email });
  
  res.json({
    success: true,
    data: {
      exists: !!user,
      isActive: user ? user.isActive : false
    }
  });
}));

// @desc    Check if wallet address exists
// @route   GET /api/auth/check-wallet/:address
// @access  Public
router.get('/check-wallet/:address', asyncHandler(async (req, res) => {
  const { address } = req.params;

  if (!validateWalletAddress(address)) {
    throw new BusinessLogicError('Invalid wallet address format');
  }

  const user = await User.findOne({ walletAddress: address });
  
  res.json({
    success: true,
    data: {
      exists: !!user,
      isActive: user ? user.isActive : false
    }
  });
}));

// @desc    Verify HR access code
// @route   POST /api/auth/verify-hr-code
// @access  Public
router.post('/verify-hr-code', asyncHandler(async (req, res) => {
  const { hrAccessCode, company } = req.body;

  if (!hrAccessCode || !company) {
    throw new BusinessLogicError('HR access code and company are required');
  }

  const companyDoc = await Company.findByHRAccessCode(hrAccessCode);
  
  if (!companyDoc) {
    throw new BusinessLogicError('Invalid HR access code');
  }

  if (companyDoc.name !== company && companyDoc._id.toString() !== company) {
    throw new BusinessLogicError(`Company identifier does not match. Expected: ${companyDoc.name} or ${companyDoc._id}, Received: ${company}`);
  }

  res.json({
    success: true,
    message: 'HR access code is valid',
    data: {
      company: companyDoc.name,
      domain: companyDoc.domain
    }
  });
}));

module.exports = router;
