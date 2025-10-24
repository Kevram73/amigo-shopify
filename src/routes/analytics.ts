import express from 'express';
import { analyticsController } from '@/controllers/analyticsController';
import { authenticate, requireMerchant } from '@/middleware/auth';

const router = express.Router();

// All analytics routes require merchant authentication
router.use(authenticate);
router.use(requireMerchant);

/**
 * @swagger
 * /api/analytics/overview:
 *   get:
 *     summary: Get analytics overview
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Analytics overview retrieved successfully
 */
router.get('/overview', analyticsController.getOverview);

/**
 * @swagger
 * /api/analytics/campaigns:
 *   get:
 *     summary: Get campaign analytics
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Campaign analytics retrieved successfully
 */
router.get('/campaigns', analyticsController.getCampaignAnalytics);

/**
 * @swagger
 * /api/analytics/referrals:
 *   get:
 *     summary: Get referral analytics
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Referral analytics retrieved successfully
 */
router.get('/referrals', analyticsController.getReferralAnalytics);

/**
 * @swagger
 * /api/analytics/rewards:
 *   get:
 *     summary: Get reward analytics
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Reward analytics retrieved successfully
 */
router.get('/rewards', analyticsController.getRewardAnalytics);

export default router;
