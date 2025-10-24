import mongoose, { Schema } from 'mongoose';
import { IMerchant } from '@/types';

const shopifyShopSchema = new Schema({
  shopDomain: {
    type: String,
    required: true,
    trim: true
  },
  accessToken: {
    type: String,
    required: true
  },
  isInstalled: {
    type: Boolean,
    default: false
  },
  installedAt: {
    type: Date
  }
}, { _id: false });

const settingsSchema = new Schema({
  currency: {
    type: String,
    default: 'USD',
    uppercase: true,
    maxlength: 3
  },
  timezone: {
    type: String,
    default: 'UTC'
  },
  language: {
    type: String,
    default: 'en',
    maxlength: 5
  },
  notifications: {
    email: {
      type: Boolean,
      default: true
    },
    push: {
      type: Boolean,
      default: true
    },
    sms: {
      type: Boolean,
      default: false
    }
  }
}, { _id: false });

const merchantSchema = new Schema<IMerchant>({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  businessName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  businessType: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  website: {
    type: String,
    trim: true,
    match: [/^https?:\/\/.+/, 'Please enter a valid website URL']
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  logo: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  subscriptionPlan: {
    type: String,
    enum: ['free', 'basic', 'premium', 'enterprise'],
    default: 'free'
  },
  subscriptionStatus: {
    type: String,
    enum: ['active', 'cancelled', 'past_due', 'incomplete'],
    default: 'active'
  },
  shopifyShop: shopifyShopSchema,
  settings: {
    type: settingsSchema,
    default: () => ({})
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
merchantSchema.index({ user: 1 });
merchantSchema.index({ isActive: 1 });
merchantSchema.index({ subscriptionPlan: 1 });
merchantSchema.index({ 'shopifyShop.shopDomain': 1 });

// Virtual for full name
merchantSchema.virtual('fullName').get(function() {
  return this.businessName;
});

// Virtual for subscription status
merchantSchema.virtual('isSubscriptionActive').get(function() {
  return this.subscriptionStatus === 'active';
});

// Instance method to update subscription
merchantSchema.methods.updateSubscription = function(plan: string, status: string) {
  this.subscriptionPlan = plan;
  this.subscriptionStatus = status;
  return this.save();
};

// Instance method to connect Shopify
merchantSchema.methods.connectShopify = function(shopDomain: string, accessToken: string) {
  this.shopifyShop = {
    shopDomain,
    accessToken,
    isInstalled: true,
    installedAt: new Date()
  };
  return this.save();
};

// Instance method to disconnect Shopify
merchantSchema.methods.disconnectShopify = function() {
  this.shopifyShop = undefined;
  return this.save();
};

// Static method to find by user
merchantSchema.statics.findByUser = function(userId: string) {
  return this.findOne({ user: userId });
};

// Static method to find active merchants
merchantSchema.statics.findActive = function() {
  return this.find({ isActive: true });
};

// Static method to find by Shopify shop
merchantSchema.statics.findByShopifyShop = function(shopDomain: string) {
  return this.findOne({ 'shopifyShop.shopDomain': shopDomain });
};

export const Merchant = mongoose.model<IMerchant>('Merchant', merchantSchema);
