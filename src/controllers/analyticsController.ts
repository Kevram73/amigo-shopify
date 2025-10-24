import { Request, Response, NextFunction } from 'express';
import { Campaign } from '@/models/Campaign';
import { Referral } from '@/models/Referral';
import { Reward } from '@/models/Reward';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { ApiResponse } from '@/types';
import { logger } from '@/utils/logger';

// Get analytics overview
export const getOverview = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;
  const { startDate, endDate } = req.query;

  // Get campaigns
  const campaigns = await Campaign.findByMerchant(merchantId);
  const activeCampaigns = campaigns.filter(c => c.isCurrentlyActive);

  // Get referral stats
  const referralStats = await Referral.getConversionStats(merchantId);

  // Get reward stats
  const rewardStats = await Reward.getRewardStats(undefined, merchantId);

  const overview = {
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
    message: 'Analytics overview retrieved successfully',
    data: overview
  };

  res.status(200).json(response);
});

// Get campaign analytics
export const getCampaignAnalytics = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;
  const { campaignId, startDate, endDate } = req.query;

  let campaigns;
  if (campaignId) {
    campaigns = await Campaign.find({ _id: campaignId, merchant: merchantId });
  } else {
    campaigns = await Campaign.findByMerchant(merchantId);
  }

  const campaignAnalytics = await Promise.all(
    campaigns.map(async (campaign) => {
      const referralStats = await Referral.getConversionStats(campaign._id);
      const rewardStats = await Reward.getRewardStats(undefined, campaign._id);

      return {
        campaign: {
          id: campaign._id,
          name: campaign.name,
          type: campaign.type,
          status: campaign.status,
          isActive: campaign.isActive,
          startDate: campaign.startDate,
          endDate: campaign.endDate
        },
        analytics: campaign.analytics,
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
    })
  );

  const response: ApiResponse = {
    success: true,
    message: 'Campaign analytics retrieved successfully',
    data: campaignAnalytics
  };

  res.status(200).json(response);
});

// Get referral analytics
export const getReferralAnalytics = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;
  const { startDate, endDate, groupBy } = req.query;

  // Build date filter
  const dateFilter: any = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) dateFilter.createdAt.$gte = new Date(startDate as string);
    if (endDate) dateFilter.createdAt.$lte = new Date(endDate as string);
  }

  // Get campaigns for merchant
  const campaigns = await Campaign.findByMerchant(merchantId);
  const campaignIds = campaigns.map(c => c._id);

  // Get referral stats
  const referralStats = await Referral.aggregate([
    {
      $match: {
        campaign: { $in: campaignIds },
        ...dateFilter
      }
    },
    {
      $group: {
        _id: groupBy === 'campaign' ? '$campaign' : null,
        totalReferrals: { $sum: 1 },
        completedReferrals: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        totalRevenue: {
          $sum: { $ifNull: ['$conversionData.orderValue', 0] }
        },
        totalCommission: {
          $sum: { $ifNull: ['$conversionData.commission', 0] }
        },
        averageOrderValue: {
          $avg: { $ifNull: ['$conversionData.orderValue', 0] }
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

  const response: ApiResponse = {
    success: true,
    message: 'Referral analytics retrieved successfully',
    data: referralStats
  };

  res.status(200).json(response);
});

// Get reward analytics
export const getRewardAnalytics = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;
  const { startDate, endDate, groupBy } = req.query;

  // Build date filter
  const dateFilter: any = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) dateFilter.createdAt.$gte = new Date(startDate as string);
    if (endDate) dateFilter.createdAt.$lte = new Date(endDate as string);
  }

  // Get campaigns for merchant
  const campaigns = await Campaign.findByMerchant(merchantId);
  const campaignIds = campaigns.map(c => c._id);

  // Get reward stats
  const rewardStats = await Reward.aggregate([
    {
      $match: {
        campaign: { $in: campaignIds },
        ...dateFilter
      }
    },
    {
      $group: {
        _id: groupBy === 'campaign' ? '$campaign' : groupBy === 'type' ? '$type' : null,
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

  const response: ApiResponse = {
    success: true,
    message: 'Reward analytics retrieved successfully',
    data: rewardStats
  };

  res.status(200).json(response);
});

export const analyticsController = {
  getOverview,
  getCampaignAnalytics,
  getReferralAnalytics,
  getRewardAnalytics
};
