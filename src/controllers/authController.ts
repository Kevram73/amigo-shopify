import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '@/models/User';
import { Merchant } from '@/models/Merchant';
import { Customer } from '@/models/Customer';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { ApiResponse } from '@/types';
import { logger } from '@/utils/logger';

// Generate JWT token
const generateToken = (userId: string): string => {
  return jwt.sign({ userId }, process.env.JWT_SECRET!, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

// Generate refresh token
const generateRefreshToken = (userId: string): string => {
  return jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET!, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d'
  });
};

// Register new user
export const register = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { email, password, firstName, lastName, phone } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw createError('User already exists with this email', 409);
  }

  // Create new user
  const user = await User.create({
    email: email.toLowerCase(),
    password,
    firstName,
    lastName,
    phone
  });

  // Generate tokens
  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Update last login
  await user.updateLastLogin();

  logger.info('User registered successfully', { userId: user._id, email: user.email });

  const response: ApiResponse = {
    success: true,
    message: 'User registered successfully',
    data: {
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        isActive: user.isActive,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt
      },
      token,
      refreshToken
    }
  };

  res.status(201).json(response);
});

// Login user
export const login = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { email, password } = req.body;

  // Find user and include password
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !user.isActive) {
    throw createError('Invalid email or password', 401);
  }

  // Check password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw createError('Invalid email or password', 401);
  }

  // Generate tokens
  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Update last login
  await user.updateLastLogin();

  // Get merchant/customer data
  const merchant = await Merchant.findOne({ user: user._id });
  const customer = await Customer.findOne({ email: user.email });

  logger.info('User logged in successfully', { userId: user._id, email: user.email });

  const response: ApiResponse = {
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        isActive: user.isActive,
        emailVerified: user.emailVerified,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt
      },
      merchant: merchant ? {
        id: merchant._id,
        businessName: merchant.businessName,
        businessType: merchant.businessType,
        subscriptionPlan: merchant.subscriptionPlan,
        isActive: merchant.isActive
      } : null,
      customer: customer ? {
        id: customer._id,
        referralCode: customer.referralCode,
        totalReferrals: customer.totalReferrals,
        totalRewards: customer.totalRewards,
        isActive: customer.isActive
      } : null,
      token,
      refreshToken
    }
  };

  res.status(200).json(response);
});

// Logout user
export const logout = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  // In a real application, you might want to blacklist the token
  // For now, we'll just return a success response
  
  logger.info('User logged out', { userId: req.user?.id });

  const response: ApiResponse = {
    success: true,
    message: 'Logout successful'
  };

  res.status(200).json(response);
});

// Get current user profile
export const getProfile = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const userId = req.user?.id;
  
  const user = await User.findById(userId);
  if (!user) {
    throw createError('User not found', 404);
  }

  // Get merchant/customer data
  const merchant = await Merchant.findOne({ user: userId });
  const customer = await Customer.findOne({ email: user.email });

  const response: ApiResponse = {
    success: true,
    message: 'Profile retrieved successfully',
    data: {
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        avatar: user.avatar,
        isActive: user.isActive,
        emailVerified: user.emailVerified,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      merchant: merchant ? {
        id: merchant._id,
        businessName: merchant.businessName,
        businessType: merchant.businessType,
        website: merchant.website,
        description: merchant.description,
        logo: merchant.logo,
        subscriptionPlan: merchant.subscriptionPlan,
        subscriptionStatus: merchant.subscriptionStatus,
        isActive: merchant.isActive,
        settings: merchant.settings,
        shopifyShop: merchant.shopifyShop,
        createdAt: merchant.createdAt,
        updatedAt: merchant.updatedAt
      } : null,
      customer: customer ? {
        id: customer._id,
        referralCode: customer.referralCode,
        totalReferrals: customer.totalReferrals,
        totalRewards: customer.totalRewards,
        totalSpent: customer.totalSpent,
        lastPurchaseDate: customer.lastPurchaseDate,
        isActive: customer.isActive,
        metadata: customer.metadata,
        createdAt: customer.createdAt,
        updatedAt: customer.updatedAt
      } : null
    }
  };

  res.status(200).json(response);
});

// Refresh token
export const refreshToken = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw createError('Refresh token is required', 400);
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as any;
    
    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      throw createError('Invalid refresh token', 401);
    }

    // Generate new tokens
    const newToken = generateToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);

    const response: ApiResponse = {
      success: true,
      message: 'Token refreshed successfully',
      data: {
        token: newToken,
        refreshToken: newRefreshToken
      }
    };

    res.status(200).json(response);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      throw createError('Invalid refresh token', 401);
    } else if (error instanceof jwt.TokenExpiredError) {
      throw createError('Refresh token expired', 401);
    } else {
      throw error;
    }
  }
});

// Forgot password
export const forgotPassword = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { email } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Don't reveal if user exists or not
    const response: ApiResponse = {
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent'
    };
    return res.status(200).json(response);
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetTokenExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  user.passwordResetToken = resetToken;
  user.passwordResetExpires = resetTokenExpires;
  await user.save();

  // In a real application, you would send an email here
  logger.info('Password reset token generated', { 
    userId: user._id, 
    email: user.email,
    resetToken 
  });

  const response: ApiResponse = {
    success: true,
    message: 'If an account with that email exists, a password reset link has been sent'
  };

  res.status(200).json(response);
});

// Reset password
export const resetPassword = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { token, password } = req.body;

  const user = await User.findOne({
    passwordResetToken: token,
    passwordResetExpires: { $gt: new Date() }
  });

  if (!user) {
    throw createError('Invalid or expired reset token', 400);
  }

  // Update password
  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  logger.info('Password reset successfully', { userId: user._id, email: user.email });

  const response: ApiResponse = {
    success: true,
    message: 'Password reset successfully'
  };

  res.status(200).json(response);
});

export const authController = {
  register,
  login,
  logout,
  getProfile,
  refreshToken,
  forgotPassword,
  resetPassword
};
