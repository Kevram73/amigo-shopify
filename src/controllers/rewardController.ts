import { Request, Response, NextFunction } from 'express';
import { Reward } from '@/models/Reward';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { ApiResponse } from '@/types';
import { logger } from '@/utils/logger';

// Get user's rewards
export const getRewards = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const userId = req.user?.id;
  const userType = req.user?.type;
  const { status, type } = req.query;

  let customerId;

  if (userType === 'customer') {
    customerId = (req as any).customer._id;
  } else {
    // For merchants, they might want to see rewards for their customers
    const { customerId: queryCustomerId } = req.query;
    if (!queryCustomerId) {
      throw createError('Customer ID is required for merchant view', 400);
    }
    customerId = queryCustomerId;
  }

  const filter: any = { customer: customerId };
  if (status) filter.status = status;
  if (type) filter.type = type;

  const rewards = await Reward.find(filter)
    .populate('campaign', 'name type')
    .populate('referral', 'referralCode status')
    .sort({ createdAt: -1 });

  const response: ApiResponse = {
    success: true,
    message: 'Rewards retrieved successfully',
    data: rewards
  };

  res.status(200).json(response);
});

// Get reward by ID
export const getReward = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user?.id;
  const userType = req.user?.type;

  let reward;

  if (userType === 'customer') {
    const customerId = (req as any).customer._id;
    reward = await Reward.findOne({ _id: id, customer: customerId })
      .populate('campaign', 'name type')
      .populate('referral', 'referralCode status');
  } else {
    // Merchant can see any reward
    reward = await Reward.findById(id)
      .populate('customer', 'firstName lastName email')
      .populate('campaign', 'name type')
      .populate('referral', 'referralCode status');
  }

  if (!reward) {
    throw createError('Reward not found', 404);
  }

  const response: ApiResponse = {
    success: true,
    message: 'Reward retrieved successfully',
    data: reward
  };

  res.status(200).json(response);
});

// Claim reward
export const claimReward = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user?.id;
  const userType = req.user?.type;

  if (userType !== 'customer') {
    throw createError('Only customers can claim rewards', 403);
  }

  const customerId = (req as any).customer._id;
  const reward = await Reward.findOne({ _id: id, customer: customerId });

  if (!reward) {
    throw createError('Reward not found', 404);
  }

  await reward.claim();

  logger.info('Reward claimed', { rewardId: id, customerId });

  const response: ApiResponse = {
    success: true,
    message: 'Reward claimed successfully',
    data: reward
  };

  res.status(200).json(response);
});

export const rewardController = {
  getRewards,
  getReward,
  claimReward
};
