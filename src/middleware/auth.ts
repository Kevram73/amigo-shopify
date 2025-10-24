import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '@/models/User';
import { Merchant } from '@/models/Merchant';
import { Customer } from '@/models/Customer';
import { createError } from './errorHandler';
import { AuthenticatedRequest } from '@/types';

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      throw createError('Access denied. No token provided.', 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    // Find user and populate merchant/customer data
    const user = await User.findById(decoded.userId).select('-password');
    if (!user || !user.isActive) {
      throw createError('Invalid token. User not found or inactive.', 401);
    }

    // Determine user type and get additional data
    let userType = 'merchant';
    let additionalData = null;

    // Check if user is a merchant
    const merchant = await Merchant.findOne({ user: user._id });
    if (merchant) {
      userType = 'merchant';
      additionalData = merchant;
    } else {
      // Check if user is a customer
      const customer = await Customer.findOne({ email: user.email });
      if (customer) {
        userType = 'customer';
        additionalData = customer;
      }
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      type: userType as 'merchant' | 'customer'
    };

    // Add additional data to request
    (req as any).merchant = additionalData;
    (req as any).customer = additionalData;

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(createError('Invalid token.', 401));
    } else if (error instanceof jwt.TokenExpiredError) {
      next(createError('Token expired.', 401));
    } else {
      next(error);
    }
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw createError('Access denied. User not authenticated.', 401);
    }

    if (roles.length && !roles.includes(req.user.type)) {
      throw createError('Access denied. Insufficient permissions.', 403);
    }

    next();
  };
};

export const requireMerchant = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (!req.user || req.user.type !== 'merchant') {
    throw createError('Access denied. Merchant access required.', 403);
  }
  next();
};

export const requireCustomer = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (!req.user || req.user.type !== 'customer') {
    throw createError('Access denied. Customer access required.', 403);
  }
  next();
};

export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
      
      const user = await User.findById(decoded.userId).select('-password');
      if (user && user.isActive) {
        const merchant = await Merchant.findOne({ user: user._id });
        const customer = await Customer.findOne({ email: user.email });
        
        req.user = {
          id: user._id.toString(),
          email: user.email,
          type: merchant ? 'merchant' : 'customer'
        };

        (req as any).merchant = merchant;
        (req as any).customer = customer;
      }
    }

    next();
  } catch (error) {
    // Continue without authentication for optional auth
    next();
  }
};
