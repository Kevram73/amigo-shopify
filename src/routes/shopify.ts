import express from 'express';
import { shopifyController } from '@/controllers/shopifyController';
import { authenticate, requireMerchant } from '@/middleware/auth';

const router = express.Router();

/**
 * @swagger
 * /api/shopify/install:
 *   post:
 *     summary: Install Shopify app
 *     tags: [Shopify]
 *     responses:
 *       200:
 *         description: Shopify app installed successfully
 */
router.post('/install', shopifyController.install);

/**
 * @swagger
 * /api/shopify/callback:
 *   get:
 *     summary: Shopify OAuth callback
 *     tags: [Shopify]
 *     responses:
 *       200:
 *         description: OAuth callback processed successfully
 */
router.get('/callback', shopifyController.callback);

/**
 * @swagger
 * /api/shopify/webhooks:
 *   post:
 *     summary: Handle Shopify webhooks
 *     tags: [Shopify]
 *     responses:
 *       200:
 *         description: Webhook processed successfully
 */
router.post('/webhooks', shopifyController.handleWebhooks);

// Routes requiring authentication
router.use(authenticate);
router.use(requireMerchant);

/**
 * @swagger
 * /api/shopify/connect:
 *   post:
 *     summary: Connect Shopify store
 *     tags: [Shopify]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Shopify store connected successfully
 */
router.post('/connect', shopifyController.connect);

/**
 * @swagger
 * /api/shopify/disconnect:
 *   post:
 *     summary: Disconnect Shopify store
 *     tags: [Shopify]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Shopify store disconnected successfully
 */
router.post('/disconnect', shopifyController.disconnect);

/**
 * @swagger
 * /api/shopify/sync:
 *   post:
 *     summary: Sync Shopify data
 *     tags: [Shopify]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Shopify data synced successfully
 */
router.post('/sync', shopifyController.sync);

export default router;
