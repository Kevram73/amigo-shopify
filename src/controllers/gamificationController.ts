import { Request, Response, NextFunction } from 'express';
import { GamificationService } from '@/services/gamificationService';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { ApiResponse } from '@/types';
import { logger } from '@/utils/logger';

// Play spin wheel game
export const playSpinWheel = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const customerId = (req as any).customer._id;
  const { campaignId } = req.body;

  if (!campaignId) {
    throw createError('Campaign ID is required', 400);
  }

  const result = await GamificationService.processSpinWheel(customerId, campaignId);

  logger.info('Spin wheel played', { customerId, campaignId, result: result.result });

  const response: ApiResponse = {
    success: true,
    message: result.message,
    data: result
  };

  res.status(200).json(response);
});

// Check pyramid level
export const checkPyramidLevel = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const customerId = (req as any).customer._id;
  const { campaignId } = req.body;

  if (!campaignId) {
    throw createError('Campaign ID is required', 400);
  }

  const result = await GamificationService.updatePyramidLevel(customerId, campaignId);

  logger.info('Pyramid level checked', { customerId, campaignId, level: result.level });

  const response: ApiResponse = {
    success: true,
    message: result.message,
    data: result
  };

  res.status(200).json(response);
});

// Get gamification status
export const getStatus = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const customerId = (req as any).customer._id;
  const { campaignId } = req.query;

  if (!campaignId) {
    throw createError('Campaign ID is required', 400);
  }

  const status = await GamificationService.getGamificationStatus(customerId, campaignId as string);

  const response: ApiResponse = {
    success: true,
    message: 'Gamification status retrieved successfully',
    data: status
  };

  res.status(200).json(response);
});

// Get leaderboard
export const getLeaderboard = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { campaignId, limit } = req.query;

  if (!campaignId) {
    throw createError('Campaign ID is required', 400);
  }

  const leaderboard = await GamificationService.getLeaderboard(
    campaignId as string, 
    parseInt(limit as string) || 10
  );

  const response: ApiResponse = {
    success: true,
    message: 'Leaderboard retrieved successfully',
    data: leaderboard
  };

  res.status(200).json(response);
});

export const gamificationController = {
  playSpinWheel,
  checkPyramidLevel,
  getStatus,
  getLeaderboard
};
