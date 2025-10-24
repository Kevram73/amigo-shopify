import { Request, Response, NextFunction } from 'express';
import { Referral } from '@/models/Referral';
import { Campaign } from '@/models/Campaign';
import { Customer } from '@/models/Customer';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { ApiResponse } from '@/types';
import { logger } from '@/utils/logger';

// Track referral click
export const trackReferral = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { referralCode, metadata } = req.body;

  // Find the customer by referral code
  const customer = await Customer.findByReferralCode(referralCode);
  if (!customer || !customer.isActive) {
    throw createError('Invalid referral code', 404);
  }

  // Find active campaigns for the merchant
  const campaigns = await Campaign.findActive();
  const merchantCampaigns = campaigns.filter(c => c.merchant.toString() === customer.merchant.toString());

  if (merchantCampaigns.length === 0) {
    throw createError('No active campaigns found', 404);
  }

  // Create referral record
  const referral = await Referral.create({
    campaign: merchantCampaigns[0]._id, // Use first active campaign
    referrer: customer._id,
    referralCode: referralCode.toUpperCase(),
    type: 'link_click',
    metadata: {
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
      ...metadata
    }
  });

  logger.info('Referral tracked', { referralId: referral._id, referralCode });

  const response: ApiResponse = {
    success: true,
    message: 'Referral tracked successfully',
    data: {
      referralId: referral._id,
      referralCode: referral.referralCode,
      referralLink: referral.referralLink
    }
  };

  res.status(200).json(response);
});

// Get referral by code
export const getReferralByCode = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { code } = req.params;

  const referral = await Referral.findByReferralCode(code);
  if (!referral) {
    throw createError('Referral not found', 404);
  }

  const response: ApiResponse = {
    success: true,
    message: 'Referral retrieved successfully',
    data: referral
  };

  res.status(200).json(response);
});

// Get user's referrals
export const getReferrals = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const userId = req.user?.id;
  const userType = req.user?.type;

  let referrals;

  if (userType === 'merchant') {
    // Get all referrals for merchant's campaigns
    const merchantId = (req as any).merchant._id;
    const campaigns = await Campaign.findByMerchant(merchantId);
    const campaignIds = campaigns.map(c => c._id);
    
    referrals = await Referral.find({ campaign: { $in: campaignIds } })
      .populate('referrer', 'firstName lastName email')
      .populate('referee', 'firstName lastName email')
      .populate('campaign', 'name type')
      .sort({ createdAt: -1 });
  } else {
    // Get referrals for customer
    const customer = (req as any).customer;
    if (!customer) {
      throw createError('Customer profile not found', 404);
    }

    referrals = await Referral.findByReferrer(customer._id)
      .populate('referee', 'firstName lastName email')
      .populate('campaign', 'name type')
      .sort({ createdAt: -1 });
  }

  const response: ApiResponse = {
    success: true,
    message: 'Referrals retrieved successfully',
    data: referrals
  };

  res.status(200).json(response);
});

// Get referral by ID
export const getReferral = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user?.id;
  const userType = req.user?.type;

  let referral;

  if (userType === 'merchant') {
    // Merchant can see any referral from their campaigns
    const merchantId = (req as any).merchant._id;
    const campaigns = await Campaign.findByMerchant(merchantId);
    const campaignIds = campaigns.map(c => c._id);
    
    referral = await Referral.findOne({ _id: id, campaign: { $in: campaignIds } })
      .populate('referrer', 'firstName lastName email')
      .populate('referee', 'firstName lastName email')
      .populate('campaign', 'name type');
  } else {
    // Customer can only see their own referrals
    const customer = (req as any).customer;
    if (!customer) {
      throw createError('Customer profile not found', 404);
    }

    referral = await Referral.findOne({ _id: id, referrer: customer._id })
      .populate('referee', 'firstName lastName email')
      .populate('campaign', 'name type');
  }

  if (!referral) {
    throw createError('Referral not found', 404);
  }

  const response: ApiResponse = {
    success: true,
    message: 'Referral retrieved successfully',
    data: referral
  };

  res.status(200).json(response);
});

export const referralController = {
  trackReferral,
  getReferralByCode,
  getReferrals,
  getReferral
};
