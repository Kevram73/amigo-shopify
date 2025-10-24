import mongoose, { Schema } from 'mongoose';
import { IReferral } from '@/types';

const metadataSchema = new Schema({
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  source: {
    type: String
  },
  medium: {
    type: String
  },
  campaign: {
    type: String
  },
  productId: {
    type: String
  },
  productName: {
    type: String
  },
  productPrice: {
    type: Number,
    min: 0
  },
  productUrl: {
    type: String
  }
}, { _id: false });

const conversionDataSchema = new Schema({
  convertedAt: {
    type: Date,
    required: true
  },
  orderId: {
    type: String
  },
  orderValue: {
    type: Number,
    required: true,
    min: 0
  },
  commission: {
    type: Number,
    required: true,
    min: 0
  }
}, { _id: false });

const rewardSchema = new Schema({
  referrer: {
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      maxlength: 3
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'cancelled'],
      default: 'pending'
    },
    paidAt: {
      type: Date
    }
  },
  referee: {
    amount: {
      type: Number,
      min: 0
    },
    currency: {
      type: String,
      uppercase: true,
      maxlength: 3
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'cancelled'],
      default: 'pending'
    },
    paidAt: {
      type: Date
    }
  }
}, { _id: false });

const referralSchema = new Schema<IReferral>({
  campaign: {
    type: Schema.Types.ObjectId,
    ref: 'Campaign',
    required: true
  },
  referrer: {
    type: Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },
  referee: {
    type: Schema.Types.ObjectId,
    ref: 'Customer'
  },
  referralCode: {
    type: String,
    required: true,
    uppercase: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'expired', 'cancelled'],
    default: 'pending'
  },
  type: {
    type: String,
    enum: ['link_click', 'signup', 'purchase'],
    required: true
  },
  metadata: {
    type: metadataSchema,
    default: () => ({})
  },
  conversionData: conversionDataSchema,
  rewards: {
    type: rewardSchema,
    default: () => ({})
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
referralSchema.index({ campaign: 1 });
referralSchema.index({ referrer: 1 });
referralSchema.index({ referee: 1 });
referralSchema.index({ referralCode: 1 });
referralSchema.index({ status: 1 });
referralSchema.index({ type: 1 });
referralSchema.index({ createdAt: -1 });
referralSchema.index({ 'metadata.ipAddress': 1 });

// Virtual for referral link
referralSchema.virtual('referralLink').get(function() {
  return `${process.env.FRONTEND_URL}/ref/${this.referralCode}`;
});

// Virtual for is converted
referralSchema.virtual('isConverted').get(function() {
  return this.status === 'completed' && this.conversionData;
});

// Virtual for total reward amount
referralSchema.virtual('totalRewardAmount').get(function() {
  const referrerAmount = this.rewards?.referrer?.amount || 0;
  const refereeAmount = this.rewards?.referee?.amount || 0;
  return referrerAmount + refereeAmount;
});

// Instance method to complete referral
referralSchema.methods.complete = function(conversionData: any) {
  this.status = 'completed';
  this.conversionData = conversionData;
  return this.save();
};

// Instance method to expire referral
referralSchema.methods.expire = function() {
  this.status = 'expired';
  return this.save();
};

// Instance method to cancel referral
referralSchema.methods.cancel = function() {
  this.status = 'cancelled';
  return this.save();
};

// Instance method to pay rewards
referralSchema.methods.payRewards = function() {
  if (this.rewards?.referrer) {
    this.rewards.referrer.status = 'paid';
    this.rewards.referrer.paidAt = new Date();
  }
  if (this.rewards?.referee) {
    this.rewards.referee.status = 'paid';
    this.rewards.referee.paidAt = new Date();
  }
  return this.save();
};

// Instance method to calculate rewards
referralSchema.methods.calculateRewards = function(campaign: any, orderValue: number) {
  const rewards = {
    referrer: {
      amount: 0,
      currency: campaign.settings?.currency || 'USD',
      status: 'pending' as const
    },
    referee: {
      amount: 0,
      currency: campaign.settings?.currency || 'USD',
      status: 'pending' as const
    }
  };

  // Calculate referrer reward
  if (campaign.rewards && campaign.rewards.length > 0) {
    const referrerReward = campaign.rewards[0]; // First reward is for referrer
    if (referrerReward.type === 'percentage') {
      rewards.referrer.amount = (orderValue * referrerReward.value) / 100;
    } else if (referrerReward.type === 'fixed') {
      rewards.referrer.amount = referrerReward.value;
    }
  }

  // Calculate referee reward (if exists)
  if (campaign.rewards && campaign.rewards.length > 1) {
    const refereeReward = campaign.rewards[1]; // Second reward is for referee
    if (refereeReward.type === 'percentage') {
      rewards.referee.amount = (orderValue * refereeReward.value) / 100;
    } else if (refereeReward.type === 'fixed') {
      rewards.referee.amount = refereeReward.value;
    }
  }

  this.rewards = rewards;
  return this.save();
};

// Static method to find by campaign
referralSchema.statics.findByCampaign = function(campaignId: string) {
  return this.find({ campaign: campaignId });
};

// Static method to find by referrer
referralSchema.statics.findByReferrer = function(referrerId: string) {
  return this.find({ referrer: referrerId });
};

// Static method to find by referee
referralSchema.statics.findByReferee = function(refereeId: string) {
  return this.find({ referee: refereeId });
};

// Static method to find by referral code
referralSchema.statics.findByReferralCode = function(referralCode: string) {
  return this.find({ referralCode: referralCode.toUpperCase() });
};

// Static method to find completed referrals
referralSchema.statics.findCompleted = function() {
  return this.find({ status: 'completed' });
};

// Static method to find pending referrals
referralSchema.statics.findPending = function() {
  return this.find({ status: 'pending' });
};

// Static method to get conversion stats
referralSchema.statics.getConversionStats = function(campaignId?: string) {
  const match = campaignId ? { campaign: campaignId } : {};
  
  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalReferrals: { $sum: 1 },
        completedReferrals: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        totalRevenue: {
          $sum: { $ifNull: ['$conversionData.orderValue', 0] }
        },
        totalCommission: {
          $sum: { $ifNull: ['$conversionData.commission', 0] }
        }
      }
    },
    {
      $addFields: {
        conversionRate: {
          $multiply: [
            { $divide: ['$completedReferrals', '$totalReferrals'] },
            100
          ]
        }
      }
    }
  ]);
};

export const Referral = mongoose.model<IReferral>('Referral', referralSchema);
