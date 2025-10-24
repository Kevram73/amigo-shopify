import { Request, Response, NextFunction } from 'express';
import axios from 'axios';
import crypto from 'crypto';
import { Merchant } from '@/models/Merchant';
import { Customer } from '@/models/Customer';
import { Referral } from '@/models/Referral';
import { Reward } from '@/models/Reward';
import { createError, asyncHandler } from '@/middleware/errorHandler';
import { ApiResponse } from '@/types';
import { logger } from '@/utils/logger';

// Install Shopify app
export const install = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { shop, hmac, ...params } = req.query;
  
  if (!shop) {
    throw createError('Shop parameter is required', 400);
  }

  // Verify HMAC
  const queryString = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join('&');

  const calculatedHmac = crypto
    .createHmac('sha256', process.env.SHOPIFY_API_SECRET!)
    .update(queryString)
    .digest('hex');

  if (hmac !== calculatedHmac) {
    throw createError('Invalid HMAC', 401);
  }

  // Generate install URL
  const installUrl = `https://${shop}.myshopify.com/admin/oauth/authorize?` +
    `client_id=${process.env.SHOPIFY_API_KEY}&` +
    `scope=${process.env.SHOPIFY_SCOPES}&` +
    `redirect_uri=${process.env.FRONTEND_URL}/shopify/callback&` +
    `state=${crypto.randomBytes(16).toString('hex')}`;

  logger.info('Shopify install initiated', { shop });

  res.redirect(installUrl);
});

// Shopify OAuth callback
export const callback = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { code, shop, state } = req.query;

  if (!code || !shop) {
    throw createError('Missing required parameters', 400);
  }

  // Exchange code for access token
  const tokenResponse = await axios.post(`https://${shop}.myshopify.com/admin/oauth/access_token`, {
    client_id: process.env.SHOPIFY_API_KEY,
    client_secret: process.env.SHOPIFY_API_SECRET,
    code
  });

  const { access_token } = tokenResponse.data;

  // Get shop information
  const shopResponse = await axios.get(`https://${shop}.myshopify.com/admin/api/2023-10/shop.json`, {
    headers: {
      'X-Shopify-Access-Token': access_token
    }
  });

  const shopData = shopResponse.data.shop;

  // Find or create merchant
  let merchant = await Merchant.findByShopifyShop(shop);
  if (!merchant) {
    // This should be handled by the user registration flow
    throw createError('Merchant account not found. Please register first.', 404);
  }

  // Connect Shopify
  await merchant.connectShopify(shop, access_token);

  logger.info('Shopify connected successfully', { shop, merchantId: merchant._id });

  // Redirect to success page
  res.redirect(`${process.env.FRONTEND_URL}/shopify/success`);
});

// Handle Shopify webhooks
export const handleWebhooks = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const hmac = req.get('X-Shopify-Hmac-Sha256');
  const topic = req.get('X-Shopify-Topic');
  const shop = req.get('X-Shopify-Shop-Domain');

  if (!hmac || !topic || !shop) {
    throw createError('Missing required webhook headers', 400);
  }

  // Verify webhook
  const body = JSON.stringify(req.body);
  const calculatedHmac = crypto
    .createHmac('sha256', process.env.SHOPIFY_WEBHOOK_SECRET!)
    .update(body, 'utf8')
    .digest('base64');

  if (hmac !== calculatedHmac) {
    throw createError('Invalid webhook signature', 401);
  }

  // Find merchant
  const merchant = await Merchant.findByShopifyShop(shop);
  if (!merchant) {
    throw createError('Merchant not found', 404);
  }

  // Handle different webhook topics
  switch (topic) {
    case 'orders/create':
      await handleOrderCreate(req.body, merchant);
      break;
    case 'orders/updated':
      await handleOrderUpdate(req.body, merchant);
      break;
    case 'customers/create':
      await handleCustomerCreate(req.body, merchant);
      break;
    case 'app/uninstalled':
      await handleAppUninstalled(merchant);
      break;
    default:
      logger.info('Unhandled webhook topic', { topic, shop });
  }

  logger.info('Webhook processed successfully', { topic, shop });

  res.status(200).json({ success: true });
});

// Connect Shopify store
export const connect = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;
  const { shopDomain, accessToken } = req.body;

  const merchant = await Merchant.findById(merchantId);
  if (!merchant) {
    throw createError('Merchant not found', 404);
  }

  await merchant.connectShopify(shopDomain, accessToken);

  logger.info('Shopify store connected', { merchantId, shopDomain });

  const response: ApiResponse = {
    success: true,
    message: 'Shopify store connected successfully',
    data: { shopDomain }
  };

  res.status(200).json(response);
});

// Disconnect Shopify store
export const disconnect = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;

  const merchant = await Merchant.findById(merchantId);
  if (!merchant) {
    throw createError('Merchant not found', 404);
  }

  await merchant.disconnectShopify();

  logger.info('Shopify store disconnected', { merchantId });

  const response: ApiResponse = {
    success: true,
    message: 'Shopify store disconnected successfully'
  };

  res.status(200).json(response);
});

// Sync Shopify data
export const sync = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const merchantId = (req as any).merchant._id;

  const merchant = await Merchant.findById(merchantId);
  if (!merchant || !merchant.shopifyShop) {
    throw createError('Shopify store not connected', 400);
  }

  // Sync customers
  await syncCustomers(merchant);

  logger.info('Shopify data synced', { merchantId });

  const response: ApiResponse = {
    success: true,
    message: 'Shopify data synced successfully'
  };

  res.status(200).json(response);
});

// Helper functions
const handleOrderCreate = async (orderData: any, merchant: any) => {
  // Check if order has referral data
  const referralCode = orderData.note_attributes?.find((attr: any) => 
    attr.name === 'referral_code'
  )?.value;

  if (referralCode) {
    // Find referral and mark as completed
    const referral = await Referral.findByReferralCode(referralCode);
    if (referral && referral.status === 'pending') {
      await referral.complete({
        convertedAt: new Date(),
        orderId: orderData.id.toString(),
        orderValue: parseFloat(orderData.total_price),
        commission: 0 // Calculate based on campaign settings
      });

      // Create rewards
      await createRewardsForOrder(referral, orderData, merchant);
    }
  }
};

const handleOrderUpdate = async (orderData: any, merchant: any) => {
  // Handle order updates if needed
  logger.info('Order updated', { orderId: orderData.id });
};

const handleCustomerCreate = async (customerData: any, merchant: any) => {
  // Create customer in our system
  const customer = await Customer.create({
    merchant: merchant._id,
    email: customerData.email,
    firstName: customerData.first_name,
    lastName: customerData.last_name,
    phone: customerData.phone,
    shopifyCustomerId: customerData.id.toString()
  });

  logger.info('Customer created', { customerId: customer._id, email: customer.email });
};

const handleAppUninstalled = async (merchant: any) => {
  await merchant.disconnectShopify();
  logger.info('App uninstalled', { merchantId: merchant._id });
};

const syncCustomers = async (merchant: any) => {
  const { shopDomain, accessToken } = merchant.shopifyShop;
  
  try {
    const response = await axios.get(
      `https://${shopDomain}/admin/api/2023-10/customers.json`,
      {
        headers: {
          'X-Shopify-Access-Token': accessToken
        }
      }
    );

    const customers = response.data.customers;
    
    for (const customerData of customers) {
      const existingCustomer = await Customer.findOne({
        merchant: merchant._id,
        shopifyCustomerId: customerData.id.toString()
      });

      if (!existingCustomer) {
        await Customer.create({
          merchant: merchant._id,
          email: customerData.email,
          firstName: customerData.first_name,
          lastName: customerData.last_name,
          phone: customerData.phone,
          shopifyCustomerId: customerData.id.toString()
        });
      }
    }
  } catch (error) {
    logger.error('Error syncing customers', error);
    throw error;
  }
};

const createRewardsForOrder = async (referral: any, orderData: any, merchant: any) => {
  // This would implement the reward creation logic based on campaign settings
  // For now, just log the action
  logger.info('Creating rewards for order', { 
    referralId: referral._id, 
    orderId: orderData.id 
  });
};

export const shopifyController = {
  install,
  callback,
  handleWebhooks,
  connect,
  disconnect,
  sync
};
