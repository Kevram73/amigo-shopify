import { Request, Response, NextFunction } from 'express';
import { Merchant } from '@/models/Merchant';
import { Campaign } from '@/models/Campaign';
import { Referral } from '@/models/Referral';
import { Reward } from '@/models/Reward';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { ApiResponse } from '@/types';
import { logger } from '@/utils/logger';

// Get merchant profile
export const getProfile = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;
  
  const merchant = await Merchant.findById(merchantId);
  if (!merchant) {
    throw createError('Merchant not found', 404);
  }

  const response: ApiResponse = {
    success: true,
    message: 'Merchant profile retrieved successfully',
    data: { merchant }
  };

  res.status(200).json(response);
});

// Update merchant profile
export const updateProfile = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;
  const { businessName, businessType, website, description, logo } = req.body;

  const merchant = await Merchant.findByIdAndUpdate(
    merchantId,
    {
      businessName,
      businessType,
      website,
      description,
      logo
    },
    { new: true, runValidators: true }
  );

  if (!merchant) {
    throw createError('Merchant not found', 404);
  }

  logger.info('Merchant profile updated', { merchantId, businessName });

  const response: ApiResponse = {
    success: true,
    message: 'Merchant profile updated successfully',
    data: { merchant }
  };

  res.status(200).json(response);
});

// Get merchant settings
export const getSettings = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;
  
  const merchant = await Merchant.findById(merchantId).select('settings');
  if (!merchant) {
    throw createError('Merchant not found', 404);
  }

  const response: ApiResponse = {
    success: true,
    message: 'Merchant settings retrieved successfully',
    data: { settings: merchant.settings }
  };

  res.status(200).json(response);
});

// Update merchant settings
export const updateSettings = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;
  const { currency, timezone, language, notifications } = req.body;

  const merchant = await Merchant.findByIdAndUpdate(
    merchantId,
    {
      'settings.currency': currency,
      'settings.timezone': timezone,
      'settings.language': language,
      'settings.notifications': notifications
    },
    { new: true, runValidators: true }
  );

  if (!merchant) {
    throw createError('Merchant not found', 404);
  }

  logger.info('Merchant settings updated', { merchantId });

  const response: ApiResponse = {
    success: true,
    message: 'Merchant settings updated successfully',
    data: { settings: merchant.settings }
  };

  res.status(200).json(response);
});

// Get merchant dashboard data
export const getDashboard = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;

  // Get campaign stats
  const campaigns = await Campaign.find({ merchant: merchantId });
  const activeCampaigns = campaigns.filter(c => c.isCurrentlyActive);
  
  // Get referral stats
  const referralStats = await Referral.getConversionStats(merchantId);
  
  // Get reward stats
  const rewardStats = await Reward.getRewardStats(undefined, merchantId);

  const dashboardData = {
    campaigns: {
      total: campaigns.length,
      active: activeCampaigns.length,
      draft: campaigns.filter(c => c.status === 'draft').length,
      completed: campaigns.filter(c => c.status === 'completed').length
    },
    referrals: referralStats[0] || {
      totalReferrals: 0,
      completedReferrals: 0,
      totalRevenue: 0,
      totalCommission: 0,
      conversionRate: 0
    },
    rewards: rewardStats[0] || {
      totalRewards: 0,
      totalAmount: 0,
      pendingRewards: 0,
      availableRewards: 0,
      claimedRewards: 0,
      expiredRewards: 0
    }
  };

  const response: ApiResponse = {
    success: true,
    message: 'Dashboard data retrieved successfully',
    data: dashboardData
  };

  res.status(200).json(response);
});

export const merchantController = {
  getProfile,
  updateProfile,
  getSettings,
  updateSettings,
  getDashboard
};
