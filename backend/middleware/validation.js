const Joi = require('joi');

// User validation schemas
const userRegistrationSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required'
    }),
  walletAddress: Joi.string()
    .pattern(/^([SM][0-9A-Z]{38}|[13][a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[a-z0-9]{39,59}|tb1[a-z0-9]{39,59})$/)
    .required()
    .messages({
      'string.pattern.base': 'Please provide a valid wallet address (Stacks, Bitcoin, or Bitcoin Testnet)',
      'any.required': 'Wallet address is required'
    }),
  name: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Name must be at least 2 characters long',
      'string.max': 'Name cannot exceed 100 characters',
      'any.required': 'Name is required'
    }),
  company: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Company name must be at least 2 characters long',
      'string.max': 'Company name cannot exceed 100 characters',
      'any.required': 'Company is required'
    }),
  department: Joi.string()
    .max(50)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Department name cannot exceed 50 characters'
    }),
  role: Joi.string()
    .valid('Technical', 'Non-Technical')
    .required()
    .messages({
      'any.only': 'Role must be either Technical or Non-Technical',
      'any.required': 'Role is required'
    }),
  bio: Joi.string()
    .max(500)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Bio cannot exceed 500 characters'
    })
});

const userUpdateSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(100)
    .optional()
    .messages({
      'string.min': 'Name must be at least 2 characters long',
      'string.max': 'Name cannot exceed 100 characters'
    }),
  company: Joi.string()
    .min(2)
    .max(100)
    .optional()
    .messages({
      'string.min': 'Company name must be at least 2 characters long',
      'string.max': 'Company name cannot exceed 100 characters'
    }),
  department: Joi.string()
    .max(50)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Department name cannot exceed 50 characters'
    }),
  role: Joi.string()
    .valid('Technical', 'Non-Technical')
    .optional()
    .messages({
      'any.only': 'Role must be either Technical or Non-Technical'
    }),
  bio: Joi.string()
    .max(500)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Bio cannot exceed 500 characters'
    })
});

// Promise validation schemas
const promiseCreateSchema = Joi.object({
  title: Joi.string()
    .min(10)
    .max(200)
    .required()
    .messages({
      'string.min': 'Promise title must be at least 10 characters long',
      'string.max': 'Promise title cannot exceed 200 characters',
      'any.required': 'Promise title is required'
    }),
  description: Joi.string()
    .min(20)
    .max(1000)
    .required()
    .messages({
      'string.min': 'Promise description must be at least 20 characters long',
      'string.max': 'Promise description cannot exceed 1000 characters',
      'any.required': 'Promise description is required'
    }),
  category: Joi.string()
    .valid('Technical', 'Non-Technical')
    .required()
    .messages({
      'any.only': 'Category must be either Technical or Non-Technical',
      'any.required': 'Category is required'
    }),
  deadline: Joi.date()
    .greater('now')
    .required()
    .messages({
      'date.greater': 'Deadline must be in the future',
      'any.required': 'Deadline is required'
    }),
  stake: Joi.number()
    .integer()
    .min(10)
    .max(1000)
    .required()
    .messages({
      'number.min': 'Minimum stake is 10 PROM',
      'number.max': 'Maximum stake is 1000 PROM',
      'any.required': 'Stake amount is required'
    }),
  tags: Joi.array()
    .items(Joi.string().max(30))
    .max(10)
    .optional()
    .messages({
      'array.max': 'Maximum 10 tags allowed',
      'string.max': 'Each tag cannot exceed 30 characters'
    }),
  priority: Joi.string()
    .valid('low', 'medium', 'high', 'critical')
    .optional()
    .default('medium')
    .messages({
      'any.only': 'Priority must be low, medium, high, or critical'
    }),
  estimatedHours: Joi.number()
    .min(0)
    .max(1000)
    .optional()
    .messages({
      'number.min': 'Estimated hours cannot be negative',
      'number.max': 'Estimated hours cannot exceed 1000'
    }),
  milestones: Joi.array()
    .items(Joi.object({
      title: Joi.string().required(),
      description: Joi.string().optional(),
      dueDate: Joi.date().greater('now').optional()
    }))
    .max(20)
    .optional()
    .messages({
      'array.max': 'Maximum 20 milestones allowed'
    })
});

const promiseUpdateSchema = Joi.object({
  title: Joi.string()
    .min(10)
    .max(200)
    .optional()
    .messages({
      'string.min': 'Promise title must be at least 10 characters long',
      'string.max': 'Promise title cannot exceed 200 characters'
    }),
  description: Joi.string()
    .min(20)
    .max(1000)
    .optional()
    .messages({
      'string.min': 'Promise description must be at least 20 characters long',
      'string.max': 'Promise description cannot exceed 1000 characters'
    }),
  deadline: Joi.date()
    .greater('now')
    .optional()
    .messages({
      'date.greater': 'Deadline must be in the future'
    }),
  tags: Joi.array()
    .items(Joi.string().max(30))
    .max(10)
    .optional()
    .messages({
      'array.max': 'Maximum 10 tags allowed',
      'string.max': 'Each tag cannot exceed 30 characters'
    }),
  priority: Joi.string()
    .valid('low', 'medium', 'high', 'critical')
    .optional()
    .messages({
      'any.only': 'Priority must be low, medium, high, or critical'
    }),
  estimatedHours: Joi.number()
    .min(0)
    .max(1000)
    .optional()
    .messages({
      'number.min': 'Estimated hours cannot be negative',
      'number.max': 'Estimated hours cannot exceed 1000'
    })
});

const promiseActionSchema = Joi.object({
  action: Joi.string()
    .valid('fulfill', 'break')
    .required()
    .messages({
      'any.only': 'Action must be either fulfill or break',
      'any.required': 'Action is required'
    }),
  notes: Joi.string()
    .max(500)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Notes cannot exceed 500 characters'
    })
});

// HR validation schemas
const hrLoginSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required'
    }),
  hrAccessCode: Joi.string()
    .min(6)
    .max(20)
    .required()
    .messages({
      'string.min': 'HR access code must be at least 6 characters',
      'string.max': 'HR access code cannot exceed 20 characters',
      'any.required': 'HR access code is required'
    }),
  name: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Name must be at least 2 characters long',
      'string.max': 'Name cannot exceed 100 characters',
      'any.required': 'Name is required'
    }),
  company: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Company name must be at least 2 characters long',
      'string.max': 'Company name cannot exceed 100 characters',
      'any.required': 'Company is required'
    }),
  walletAddress: Joi.string()
    .pattern(/^([SM][0-9A-Z]{38}|[13][a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[a-z0-9]{39,59}|tb1[a-z0-9]{39,59})$/)
    .required()
    .messages({
      'string.pattern.base': 'Please provide a valid wallet address (Stacks, Bitcoin, or Bitcoin Testnet)',
      'any.required': 'Wallet address is required'
    })
});

// Company validation schemas
const companyCreateSchema = Joi.object({
  name: Joi.string()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Company name must be at least 2 characters long',
      'string.max': 'Company name cannot exceed 100 characters',
      'any.required': 'Company name is required'
    }),
  domain: Joi.string()
    .domain()
    .optional()
    .messages({
      'string.domain': 'Please provide a valid domain'
    }),
  description: Joi.string()
    .max(500)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Description cannot exceed 500 characters'
    }),
  industry: Joi.string()
    .max(50)
    .optional()
    .allow('')
    .messages({
      'string.max': 'Industry cannot exceed 50 characters'
    }),
  size: Joi.string()
    .valid('1-10', '11-50', '51-200', '201-500', '501-1000', '1000+')
    .optional()
    .default('1-10')
    .messages({
      'any.only': 'Size must be one of: 1-10, 11-50, 51-200, 201-500, 501-1000, 1000+'
    })
});

// Analytics validation schemas
const analyticsQuerySchema = Joi.object({
  period: Joi.string()
    .valid('daily', 'weekly', 'monthly', 'quarterly', 'yearly')
    .optional()
    .default('monthly')
    .messages({
      'any.only': 'Period must be daily, weekly, monthly, quarterly, or yearly'
    }),
  startDate: Joi.date()
    .optional()
    .messages({
      'date.base': 'Start date must be a valid date'
    }),
  endDate: Joi.date()
    .greater(Joi.ref('startDate'))
    .optional()
    .messages({
      'date.base': 'End date must be a valid date',
      'date.greater': 'End date must be after start date'
    }),
  department: Joi.string()
    .max(50)
    .optional()
    .messages({
      'string.max': 'Department name cannot exceed 50 characters'
    }),
  category: Joi.string()
    .valid('Technical', 'Non-Technical')
    .optional()
    .messages({
      'any.only': 'Category must be either Technical or Non-Technical'
    })
});

// Search validation schemas
const searchSchema = Joi.object({
  q: Joi.string()
    .min(1)
    .max(100)
    .required()
    .messages({
      'string.min': 'Search query must be at least 1 character',
      'string.max': 'Search query cannot exceed 100 characters',
      'any.required': 'Search query is required'
    }),
  type: Joi.string()
    .valid('users', 'promises', 'all')
    .optional()
    .default('all')
    .messages({
      'any.only': 'Search type must be users, promises, or all'
    }),
  filters: Joi.object({
    status: Joi.string()
      .valid('active', 'fulfilled', 'broken', 'overdue')
      .optional(),
    category: Joi.string()
      .valid('Technical', 'Non-Technical')
      .optional(),
    department: Joi.string()
      .max(50)
      .optional(),
    company: Joi.string()
      .max(100)
      .optional()
  }).optional()
});

// Pagination validation schema
const paginationSchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .optional()
    .default(1)
    .messages({
      'number.min': 'Page must be at least 1'
    }),
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .optional()
    .default(10)
    .messages({
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    }),
  sort: Joi.string()
    .optional()
    .messages({
      'string.base': 'Sort must be a string'
    }),
  order: Joi.string()
    .valid('asc', 'desc')
    .optional()
    .default('desc')
    .messages({
      'any.only': 'Order must be either asc or desc'
    })
});

// Validation middleware factory
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errorMessage = error.details
        .map(detail => detail.message)
        .join(', ');
      
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    req[property] = value;
    next();
  };
};

// Custom validation functions
const validateObjectId = (id) => {
  return /^[0-9a-fA-F]{24}$/.test(id);
};

const validateEmail = (email) => {
  return /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(email);
};

const validateWalletAddress = (address) => {
  return /^([SM][0-9A-Z]{38}|[13][a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[a-z0-9]{39,59}|tb1[a-z0-9]{39,59})$/.test(address);
};

const validateDateRange = (startDate, endDate) => {
  return new Date(startDate) < new Date(endDate);
};

module.exports = {
  // Schemas
  userRegistrationSchema,
  userUpdateSchema,
  promiseCreateSchema,
  promiseUpdateSchema,
  promiseActionSchema,
  hrLoginSchema,
  companyCreateSchema,
  analyticsQuerySchema,
  searchSchema,
  paginationSchema,
  
  // Middleware
  validate,
  
  // Custom validators
  validateObjectId,
  validateEmail,
  validateWalletAddress,
  validateDateRange
};
