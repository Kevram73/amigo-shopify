import mongoose, { Schema } from 'mongoose';
import { IReward } from '@/types';

const rewardSchema = new Schema<IReward>({
  customer: {
    type: Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },
  campaign: {
    type: Schema.Types.ObjectId,
    ref: 'Campaign',
    required: true
  },
  referral: {
    type: Schema.Types.ObjectId,
    ref: 'Referral'
  },
  type: {
    type: String,
    enum: ['referral_bonus', 'conversion_bonus', 'spin_wheel', 'pyramid_level', 'custom'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    required: true,
    uppercase: true,
    maxlength: 3,
    default: 'USD'
  },
  status: {
    type: String,
    enum: ['pending', 'available', 'claimed', 'expired', 'cancelled'],
    default: 'pending'
  },
  description: {
    type: String,
    required: true,
    maxlength: 200
  },
  expiresAt: {
    type: Date
  },
  claimedAt: {
    type: Date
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
rewardSchema.index({ customer: 1 });
rewardSchema.index({ campaign: 1 });
rewardSchema.index({ referral: 1 });
rewardSchema.index({ status: 1 });
rewardSchema.index({ type: 1 });
rewardSchema.index({ expiresAt: 1 });
rewardSchema.index({ createdAt: -1 });

// Virtual for is expired
rewardSchema.virtual('isExpired').get(function() {
  return this.expiresAt && this.expiresAt < new Date();
});

// Virtual for is claimable
rewardSchema.virtual('isClaimable').get(function() {
  return this.status === 'available' && 
         (!this.expiresAt || this.expiresAt > new Date());
});

// Pre-save middleware to check expiration
rewardSchema.pre('save', function(next) {
  if (this.expiresAt && this.expiresAt < new Date() && this.status === 'available') {
    this.status = 'expired';
  }
  next();
});

// Instance method to claim reward
rewardSchema.methods.claim = function() {
  if (this.status !== 'available') {
    throw new Error('Reward is not available for claiming');
  }
  
  if (this.isExpired) {
    throw new Error('Reward has expired');
  }
  
  this.status = 'claimed';
  this.claimedAt = new Date();
  return this.save();
};

// Instance method to cancel reward
rewardSchema.methods.cancel = function() {
  if (this.status === 'claimed') {
    throw new Error('Cannot cancel a claimed reward');
  }
  
  this.status = 'cancelled';
  return this.save();
};

// Instance method to make available
rewardSchema.methods.makeAvailable = function() {
  if (this.status !== 'pending') {
    throw new Error('Only pending rewards can be made available');
  }
  
  this.status = 'available';
  return this.save();
};

// Instance method to expire reward
rewardSchema.methods.expire = function() {
  if (this.status === 'claimed') {
    throw new Error('Cannot expire a claimed reward');
  }
  
  this.status = 'expired';
  return this.save();
};

// Static method to find by customer
rewardSchema.statics.findByCustomer = function(customerId: string) {
  return this.find({ customer: customerId });
};

// Static method to find by campaign
rewardSchema.statics.findByCampaign = function(campaignId: string) {
  return this.find({ campaign: campaignId });
};

// Static method to find available rewards
rewardSchema.statics.findAvailable = function() {
  return this.find({ 
    status: 'available',
    expiresAt: { $gt: new Date() }
  });
};

// Static method to find expired rewards
rewardSchema.statics.findExpired = function() {
  return this.find({
    status: 'available',
    expiresAt: { $lte: new Date() }
  });
};

// Static method to find by type
rewardSchema.statics.findByType = function(type: string) {
  return this.find({ type });
};

// Static method to find pending rewards
rewardSchema.statics.findPending = function() {
  return this.find({ status: 'pending' });
};

// Static method to find claimed rewards
rewardSchema.statics.findClaimed = function() {
  return this.find({ status: 'claimed' });
};

// Static method to get reward stats
rewardSchema.statics.getRewardStats = function(customerId?: string, campaignId?: string) {
  const match: any = {};
  if (customerId) match.customer = customerId;
  if (campaignId) match.campaign = campaignId;
  
  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalRewards: { $sum: 1 },
        totalAmount: { $sum: '$amount' },
        pendingRewards: {
          $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
        },
        availableRewards: {
          $sum: { $cond: [{ $eq: ['$status', 'available'] }, 1, 0] }
        },
        claimedRewards: {
          $sum: { $cond: [{ $eq: ['$status', 'claimed'] }, 1, 0] }
        },
        expiredRewards: {
          $sum: { $cond: [{ $eq: ['$status', 'expired'] }, 1, 0] }
        },
        pendingAmount: {
          $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0] }
        },
        availableAmount: {
          $sum: { $cond: [{ $eq: ['$status', 'available'] }, '$amount', 0] }
        },
        claimedAmount: {
          $sum: { $cond: [{ $eq: ['$status', 'claimed'] }, '$amount', 0] }
        }
      }
    }
  ]);
};

export const Reward = mongoose.model<IReward>('Reward', rewardSchema);
