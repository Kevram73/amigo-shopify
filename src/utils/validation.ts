import Joi from 'joi';

// User validation schemas
export const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  firstName: Joi.string().max(50).required(),
  lastName: Joi.string().max(50).required(),
  phone: Joi.string().pattern(/^\+?[\d\s\-\(\)]+$/).optional()
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required()
});

export const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  password: Joi.string().min(6).required()
});

// Merchant validation schemas
export const merchantProfileSchema = Joi.object({
  businessName: Joi.string().max(100).required(),
  businessType: Joi.string().max(50).required(),
  website: Joi.string().uri().optional(),
  description: Joi.string().max(500).optional(),
  logo: Joi.string().uri().optional()
});

export const merchantSettingsSchema = Joi.object({
  currency: Joi.string().length(3).uppercase().optional(),
  timezone: Joi.string().optional(),
  language: Joi.string().max(5).optional(),
  notifications: Joi.object({
    email: Joi.boolean().optional(),
    push: Joi.boolean().optional(),
    sms: Joi.boolean().optional()
  }).optional()
});

// Campaign validation schemas
export const campaignSchema = Joi.object({
  name: Joi.string().max(100).required(),
  description: Joi.string().max(500).optional(),
  type: Joi.string().valid('referral', 'spin_wheel', 'pyramid', 'custom').required(),
  startDate: Joi.date().required(),
  endDate: Joi.date().greater(Joi.ref('startDate')).optional(),
  settings: Joi.object({
    maxReferralsPerUser: Joi.number().min(1).optional(),
    maxRewardsPerUser: Joi.number().min(1).optional(),
    requireEmailVerification: Joi.boolean().optional(),
    allowSelfReferral: Joi.boolean().optional(),
    minPurchaseAmount: Joi.number().min(0).optional(),
    maxPurchaseAmount: Joi.number().min(0).optional()
  }).optional(),
  rewards: Joi.array().items(
    Joi.object({
      type: Joi.string().valid('percentage', 'fixed', 'product', 'points').required(),
      value: Joi.number().min(0).required(),
      currency: Joi.string().length(3).uppercase().optional(),
      productId: Joi.string().optional(),
      description: Joi.string().max(200).required()
    })
  ).min(1).required(),
  gamification: Joi.object({
    spinWheel: Joi.object({
      isEnabled: Joi.boolean().optional(),
      segments: Joi.array().items(
        Joi.object({
          label: Joi.string().max(50).required(),
          value: Joi.number().min(0).required(),
          probability: Joi.number().min(0).max(100).required(),
          type: Joi.string().valid('discount', 'points', 'product').required()
        })
      ).optional()
    }).optional(),
    pyramid: Joi.object({
      isEnabled: Joi.boolean().optional(),
      levels: Joi.array().items(
        Joi.object({
          level: Joi.number().min(1).required(),
          requiredReferrals: Joi.number().min(1).required(),
          reward: Joi.object({
            type: Joi.string().valid('percentage', 'fixed', 'product').required(),
            value: Joi.number().min(0).required(),
            currency: Joi.string().length(3).uppercase().optional(),
            productId: Joi.string().optional()
          }).required()
        })
      ).optional()
    }).optional()
  }).optional()
});

// Referral validation schemas
export const trackReferralSchema = Joi.object({
  referralCode: Joi.string().required(),
  metadata: Joi.object({
    ipAddress: Joi.string().ip().optional(),
    userAgent: Joi.string().optional(),
    source: Joi.string().optional(),
    medium: Joi.string().optional(),
    campaign: Joi.string().optional(),
    productId: Joi.string().optional(),
    productName: Joi.string().optional(),
    productPrice: Joi.number().min(0).optional(),
    productUrl: Joi.string().uri().optional()
  }).optional()
});

// Reward validation schemas
export const claimRewardSchema = Joi.object({
  rewardId: Joi.string().required()
});

// Shopify validation schemas
export const shopifyConnectSchema = Joi.object({
  shopDomain: Joi.string().required(),
  accessToken: Joi.string().required()
});

// Query validation schemas
export const paginationSchema = Joi.object({
  page: Joi.number().min(1).default(1),
  limit: Joi.number().min(1).max(100).default(10)
});

export const dateRangeSchema = Joi.object({
  startDate: Joi.date().optional(),
  endDate: Joi.date().greater(Joi.ref('startDate')).optional()
});

// Validation middleware
export const validate = (schema: Joi.ObjectSchema) => {
  return (req: any, res: any, next: any) => {
    const { error, value } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        error: error.details[0].message
      });
    }
    req.body = value;
    next();
  };
};

export const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: any, res: any, next: any) => {
    const { error, value } = schema.validate(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Query validation error',
        error: error.details[0].message
      });
    }
    req.query = value;
    next();
  };
};
