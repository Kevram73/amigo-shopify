import { Request, Response, NextFunction } from 'express';
import { Campaign } from '@/models/Campaign';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { ApiResponse } from '@/types';
import { logger } from '@/utils/logger';

// Get all campaigns for merchant
export const getCampaigns = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;
  const { page = 1, limit = 10, status, type } = req.query;

  const filter: any = { merchant: merchantId };
  if (status) filter.status = status;
  if (type) filter.type = type;

  const campaigns = await Campaign.find(filter)
    .sort({ createdAt: -1 })
    .limit(Number(limit) * 1)
    .skip((Number(page) - 1) * Number(limit));

  const total = await Campaign.countDocuments(filter);

  const response: ApiResponse = {
    success: true,
    message: 'Campaigns retrieved successfully',
    data: campaigns,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit))
    }
  };

  res.status(200).json(response);
});

// Create new campaign
export const createCampaign = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;
  const campaignData = { ...req.body, merchant: merchantId };

  const campaign = await Campaign.create(campaignData);

  logger.info('Campaign created', { campaignId: campaign._id, merchantId });

  const response: ApiResponse = {
    success: true,
    message: 'Campaign created successfully',
    data: campaign
  };

  res.status(201).json(response);
});

// Get campaign by ID
export const getCampaign = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const merchantId = (req as any).merchant._id;

  const campaign = await Campaign.findOne({ _id: id, merchant: merchantId });
  if (!campaign) {
    throw createError('Campaign not found', 404);
  }

  const response: ApiResponse = {
    success: true,
    message: 'Campaign retrieved successfully',
    data: campaign
  };

  res.status(200).json(response);
});

// Update campaign
export const updateCampaign = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const merchantId = (req as any).merchant._id;

  const campaign = await Campaign.findOneAndUpdate(
    { _id: id, merchant: merchantId },
    req.body,
    { new: true, runValidators: true }
  );

  if (!campaign) {
    throw createError('Campaign not found', 404);
  }

  logger.info('Campaign updated', { campaignId: id, merchantId });

  const response: ApiResponse = {
    success: true,
    message: 'Campaign updated successfully',
    data: campaign
  };

  res.status(200).json(response);
});

// Delete campaign
export const deleteCampaign = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const merchantId = (req as any).merchant._id;

  const campaign = await Campaign.findOneAndDelete({ _id: id, merchant: merchantId });
  if (!campaign) {
    throw createError('Campaign not found', 404);
  }

  logger.info('Campaign deleted', { campaignId: id, merchantId });

  const response: ApiResponse = {
    success: true,
    message: 'Campaign deleted successfully'
  };

  res.status(200).json(response);
});

// Activate campaign
export const activateCampaign = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const merchantId = (req as any).merchant._id;

  const campaign = await Campaign.findOne({ _id: id, merchant: merchantId });
  if (!campaign) {
    throw createError('Campaign not found', 404);
  }

  await campaign.activate();

  logger.info('Campaign activated', { campaignId: id, merchantId });

  const response: ApiResponse = {
    success: true,
    message: 'Campaign activated successfully',
    data: campaign
  };

  res.status(200).json(response);
});

// Pause campaign
export const pauseCampaign = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const merchantId = (req as any).merchant._id;

  const campaign = await Campaign.findOne({ _id: id, merchant: merchantId });
  if (!campaign) {
    throw createError('Campaign not found', 404);
  }

  await campaign.pause();

  logger.info('Campaign paused', { campaignId: id, merchantId });

  const response: ApiResponse = {
    success: true,
    message: 'Campaign paused successfully',
    data: campaign
  };

  res.status(200).json(response);
});

export const campaignController = {
  getCampaigns,
  createCampaign,
  getCampaign,
  updateCampaign,
  deleteCampaign,
  activateCampaign,
  pauseCampaign
};
