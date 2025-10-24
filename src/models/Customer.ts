import mongoose, { Schema } from 'mongoose';
import { ICustomer } from '@/types';

const customerSchema = new Schema<ICustomer>({
  merchant: {
    type: Schema.Types.ObjectId,
    ref: 'Merchant',
    required: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  firstName: {
    type: String,
    trim: true,
    maxlength: 50
  },
  lastName: {
    type: String,
    trim: true,
    maxlength: 50
  },
  phone: {
    type: String,
    trim: true,
    match: [/^\+?[\d\s\-\(\)]+$/, 'Please enter a valid phone number']
  },
  avatar: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  totalReferrals: {
    type: Number,
    default: 0,
    min: 0
  },
  totalRewards: {
    type: Number,
    default: 0,
    min: 0
  },
  totalSpent: {
    type: Number,
    default: 0,
    min: 0
  },
  lastPurchaseDate: {
    type: Date
  },
  referralCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  referredBy: {
    type: Schema.Types.ObjectId,
    ref: 'Customer'
  },
  shopifyCustomerId: {
    type: String
  },
  metadata: {
    type: Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
customerSchema.index({ merchant: 1, email: 1 }, { unique: true });
customerSchema.index({ referralCode: 1 }, { unique: true });
customerSchema.index({ merchant: 1 });
customerSchema.index({ isActive: 1 });
customerSchema.index({ referredBy: 1 });
customerSchema.index({ shopifyCustomerId: 1 });

// Virtual for full name
customerSchema.virtual('fullName').get(function() {
  if (this.firstName && this.lastName) {
    return `${this.firstName} ${this.lastName}`;
  }
  return this.firstName || this.lastName || this.email;
});

// Virtual for referral link
customerSchema.virtual('referralLink').get(function() {
  return `${process.env.FRONTEND_URL}/ref/${this.referralCode}`;
});

// Pre-save middleware to generate referral code
customerSchema.pre('save', function(next) {
  if (!this.referralCode) {
    this.referralCode = this.generateReferralCode();
  }
  next();
});

// Instance method to generate referral code
customerSchema.methods.generateReferralCode = function(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Instance method to update stats
customerSchema.methods.updateStats = function(stats: {
  totalReferrals?: number;
  totalRewards?: number;
  totalSpent?: number;
  lastPurchaseDate?: Date;
}) {
  Object.assign(this, stats);
  return this.save();
};

// Instance method to add referral
customerSchema.methods.addReferral = function() {
  this.totalReferrals += 1;
  return this.save();
};

// Instance method to add reward
customerSchema.methods.addReward = function(amount: number) {
  this.totalRewards += amount;
  return this.save();
};

// Instance method to add purchase
customerSchema.methods.addPurchase = function(amount: number) {
  this.totalSpent += amount;
  this.lastPurchaseDate = new Date();
  return this.save();
};

// Static method to find by email and merchant
customerSchema.statics.findByEmailAndMerchant = function(email: string, merchantId: string) {
  return this.findOne({ email: email.toLowerCase(), merchant: merchantId });
};

// Static method to find by referral code
customerSchema.statics.findByReferralCode = function(referralCode: string) {
  return this.findOne({ referralCode: referralCode.toUpperCase() });
};

// Static method to find by merchant
customerSchema.statics.findByMerchant = function(merchantId: string) {
  return this.find({ merchant: merchantId });
};

// Static method to find active customers
customerSchema.statics.findActive = function() {
  return this.find({ isActive: true });
};

// Static method to find top referrers
customerSchema.statics.findTopReferrers = function(merchantId: string, limit: number = 10) {
  return this.find({ merchant: merchantId, isActive: true })
    .sort({ totalReferrals: -1 })
    .limit(limit);
};

export const Customer = mongoose.model<ICustomer>('Customer', customerSchema);
