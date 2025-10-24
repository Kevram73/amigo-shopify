import { Document } from 'mongoose';

// Base interfaces
export interface IBaseDocument extends Document {
  createdAt: Date;
  updatedAt: Date;
}

// User types
export interface IUser extends IBaseDocument {
  _id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  avatar?: string;
  isActive: boolean;
  lastLogin?: Date;
  emailVerified: boolean;
  emailVerificationToken?: string;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
}

// Merchant types
export interface IMerchant extends IBaseDocument {
  _id: string;
  user: string; // Reference to User
  businessName: string;
  businessType: string;
  website?: string;
  description?: string;
  logo?: string;
  isActive: boolean;
  subscriptionPlan: 'free' | 'basic' | 'premium' | 'enterprise';
  subscriptionStatus: 'active' | 'cancelled' | 'past_due' | 'incomplete';
  shopifyShop?: {
    shopDomain: string;
    accessToken: string;
    isInstalled: boolean;
    installedAt?: Date;
  };
  settings: {
    currency: string;
    timezone: string;
    language: string;
    notifications: {
      email: boolean;
      push: boolean;
      sms: boolean;
    };
  };
}

// Campaign types
export interface ICampaign extends IBaseDocument {
  _id: string;
  merchant: string; // Reference to Merchant
  name: string;
  description?: string;
  type: 'referral' | 'spin_wheel' | 'pyramid' | 'custom';
  status: 'draft' | 'active' | 'paused' | 'completed' | 'cancelled';
  startDate: Date;
  endDate?: Date;
  isActive: boolean;
  settings: {
    maxReferralsPerUser?: number;
    maxRewardsPerUser?: number;
    requireEmailVerification: boolean;
    allowSelfReferral: boolean;
    minPurchaseAmount?: number;
    maxPurchaseAmount?: number;
  };
  rewards: {
    type: 'percentage' | 'fixed' | 'product' | 'points';
    value: number;
    currency?: string;
    productId?: string;
    description: string;
  }[];
  gamification?: {
    spinWheel?: {
      isEnabled: boolean;
      segments: {
        label: string;
        value: number;
        probability: number;
        type: 'discount' | 'points' | 'product';
      }[];
    };
    pyramid?: {
      isEnabled: boolean;
      levels: {
        level: number;
        requiredReferrals: number;
        reward: {
          type: 'percentage' | 'fixed' | 'product';
          value: number;
          currency?: string;
          productId?: string;
        };
      }[];
    };
  };
  analytics: {
    totalReferrals: number;
    totalConversions: number;
    totalRewards: number;
    conversionRate: number;
    revenue: number;
  };
}

// Customer types
export interface ICustomer extends IBaseDocument {
  _id: string;
  merchant: string; // Reference to Merchant
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatar?: string;
  isActive: boolean;
  totalReferrals: number;
  totalRewards: number;
  totalSpent: number;
  lastPurchaseDate?: Date;
  referralCode: string;
  referredBy?: string; // Reference to Customer
  shopifyCustomerId?: string;
  metadata?: Record<string, any>;
}

// Referral types
export interface IReferral extends IBaseDocument {
  _id: string;
  campaign: string; // Reference to Campaign
  referrer: string; // Reference to Customer
  referee?: string; // Reference to Customer (when they sign up)
  referralCode: string;
  status: 'pending' | 'completed' | 'expired' | 'cancelled';
  type: 'link_click' | 'signup' | 'purchase';
  metadata: {
    ipAddress?: string;
    userAgent?: string;
    source?: string;
    medium?: string;
    campaign?: string;
    productId?: string;
    productName?: string;
    productPrice?: number;
    productUrl?: string;
  };
  conversionData?: {
    convertedAt: Date;
    orderId?: string;
    orderValue: number;
    commission: number;
  };
  rewards: {
    referrer: {
      amount: number;
      currency: string;
      status: 'pending' | 'paid' | 'cancelled';
      paidAt?: Date;
    };
    referee?: {
      amount: number;
      currency: string;
      status: 'pending' | 'paid' | 'cancelled';
      paidAt?: Date;
    };
  };
}

// Reward types
export interface IReward extends IBaseDocument {
  _id: string;
  customer: string; // Reference to Customer
  campaign: string; // Reference to Campaign
  referral?: string; // Reference to Referral
  type: 'referral_bonus' | 'conversion_bonus' | 'spin_wheel' | 'pyramid_level' | 'custom';
  amount: number;
  currency: string;
  status: 'pending' | 'available' | 'claimed' | 'expired' | 'cancelled';
  description: string;
  expiresAt?: Date;
  claimedAt?: Date;
  metadata?: Record<string, any>;
}

// Analytics types
export interface IAnalytics extends IBaseDocument {
  _id: string;
  merchant: string; // Reference to Merchant
  campaign?: string; // Reference to Campaign
  date: Date;
  metrics: {
    referrals: {
      total: number;
      new: number;
      completed: number;
    };
    conversions: {
      total: number;
      revenue: number;
      averageOrderValue: number;
    };
    rewards: {
      total: number;
      paid: number;
      pending: number;
    };
    engagement: {
      clicks: number;
      shares: number;
      spins: number;
    };
  };
  breakdown?: {
    bySource?: Record<string, number>;
    byProduct?: Record<string, number>;
    byCustomer?: Record<string, number>;
  };
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// Request types
export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    type: 'merchant' | 'customer';
  };
}

// Shopify types
export interface ShopifyWebhook {
  id: number;
  topic: string;
  data: any;
  created_at: string;
}

export interface ShopifyOrder {
  id: number;
  email: string;
  total_price: string;
  currency: string;
  customer: {
    id: number;
    email: string;
    first_name: string;
    last_name: string;
  };
  line_items: Array<{
    id: number;
    product_id: number;
    title: string;
    price: string;
    quantity: number;
  }>;
}

// Gamification types
export interface SpinWheelResult {
  segment: string;
  value: number;
  type: 'discount' | 'points' | 'product';
  description: string;
}

export interface PyramidLevel {
  level: number;
  requiredReferrals: number;
  reward: {
    type: 'percentage' | 'fixed' | 'product';
    value: number;
    currency?: string;
    productId?: string;
  };
  achieved: boolean;
  achievedAt?: Date;
}
