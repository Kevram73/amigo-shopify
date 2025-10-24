import mongoose, { Schema } from 'mongoose';
import { ICampaign } from '@/types';

const rewardSchema = new Schema({
  type: {
    type: String,
    enum: ['percentage', 'fixed', 'product', 'points'],
    required: true
  },
  value: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    uppercase: true,
    maxlength: 3
  },
  productId: {
    type: String
  },
  description: {
    type: String,
    required: true,
    maxlength: 200
  }
}, { _id: false });

const spinWheelSegmentSchema = new Schema({
  label: {
    type: String,
    required: true,
    maxlength: 50
  },
  value: {
    type: Number,
    required: true,
    min: 0
  },
  probability: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  type: {
    type: String,
    enum: ['discount', 'points', 'product'],
    required: true
  }
}, { _id: false });

const spinWheelSchema = new Schema({
  isEnabled: {
    type: Boolean,
    default: false
  },
  segments: [spinWheelSegmentSchema]
}, { _id: false });

const pyramidLevelSchema = new Schema({
  level: {
    type: Number,
    required: true,
    min: 1
  },
  requiredReferrals: {
    type: Number,
    required: true,
    min: 1
  },
  reward: {
    type: {
      type: String,
      enum: ['percentage', 'fixed', 'product'],
      required: true
    },
    value: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      uppercase: true,
      maxlength: 3
    },
    productId: {
      type: String
    }
  }
}, { _id: false });

const pyramidSchema = new Schema({
  isEnabled: {
    type: Boolean,
    default: false
  },
  levels: [pyramidLevelSchema]
}, { _id: false });

const gamificationSchema = new Schema({
  spinWheel: spinWheelSchema,
  pyramid: pyramidSchema
}, { _id: false });

const campaignSettingsSchema = new Schema({
  maxReferralsPerUser: {
    type: Number,
    min: 1
  },
  maxRewardsPerUser: {
    type: Number,
    min: 1
  },
  requireEmailVerification: {
    type: Boolean,
    default: false
  },
  allowSelfReferral: {
    type: Boolean,
    default: false
  },
  minPurchaseAmount: {
    type: Number,
    min: 0
  },
  maxPurchaseAmount: {
    type: Number,
    min: 0
  }
}, { _id: false });

const analyticsSchema = new Schema({
  totalReferrals: {
    type: Number,
    default: 0,
    min: 0
  },
  totalConversions: {
    type: Number,
    default: 0,
    min: 0
  },
  totalRewards: {
    type: Number,
    default: 0,
    min: 0
  },
  conversionRate: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  revenue: {
    type: Number,
    default: 0,
    min: 0
  }
}, { _id: false });

const campaignSchema = new Schema<ICampaign>({
  merchant: {
    type: Schema.Types.ObjectId,
    ref: 'Merchant',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  type: {
    type: String,
    enum: ['referral', 'spin_wheel', 'pyramid', 'custom'],
    required: true
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'paused', 'completed', 'cancelled'],
    default: 'draft'
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date
  },
  isActive: {
    type: Boolean,
    default: true
  },
  settings: {
    type: campaignSettingsSchema,
    default: () => ({})
  },
  rewards: [rewardSchema],
  gamification: gamificationSchema,
  analytics: {
    type: analyticsSchema,
    default: () => ({})
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
campaignSchema.index({ merchant: 1 });
campaignSchema.index({ status: 1 });
campaignSchema.index({ isActive: 1 });
campaignSchema.index({ startDate: 1, endDate: 1 });
campaignSchema.index({ type: 1 });

// Virtual for campaign duration
campaignSchema.virtual('duration').get(function() {
  if (this.endDate) {
    return this.endDate.getTime() - this.startDate.getTime();
  }
  return null;
});

// Virtual for is currently active
campaignSchema.virtual('isCurrentlyActive').get(function() {
  const now = new Date();
  return this.isActive && 
         this.status === 'active' && 
         this.startDate <= now && 
         (!this.endDate || this.endDate >= now);
});

// Instance method to activate campaign
campaignSchema.methods.activate = function() {
  this.status = 'active';
  this.isActive = true;
  return this.save();
};

// Instance method to pause campaign
campaignSchema.methods.pause = function() {
  this.status = 'paused';
  this.isActive = false;
  return this.save();
};

// Instance method to complete campaign
campaignSchema.methods.complete = function() {
  this.status = 'completed';
  this.isActive = false;
  return this.save();
};

// Instance method to update analytics
campaignSchema.methods.updateAnalytics = function(metrics: Partial<typeof analyticsSchema>) {
  Object.assign(this.analytics, metrics);
  return this.save();
};

// Static method to find by merchant
campaignSchema.statics.findByMerchant = function(merchantId: string) {
  return this.find({ merchant: merchantId });
};

// Static method to find active campaigns
campaignSchema.statics.findActive = function() {
  const now = new Date();
  return this.find({
    isActive: true,
    status: 'active',
    startDate: { $lte: now },
    $or: [
      { endDate: { $exists: false } },
      { endDate: { $gte: now } }
    ]
  });
};

// Static method to find by type
campaignSchema.statics.findByType = function(type: string) {
  return this.find({ type });
};

export const Campaign = mongoose.model<ICampaign>('Campaign', campaignSchema);
