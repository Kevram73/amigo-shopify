import express from 'express';
import { referralController } from '@/controllers/referralController';
import { authenticate, optionalAuth } from '@/middleware/auth';

const router = express.Router();

/**
 * @swagger
 * /api/referrals/track:
 *   post:
 *     summary: Track referral click
 *     tags: [Referrals]
 *     responses:
 *       200:
 *         description: Referral tracked successfully
 */
router.post('/track', referralController.trackReferral);

/**
 * @swagger
 * /api/referrals/{code}:
 *   get:
 *     summary: Get referral by code
 *     tags: [Referrals]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Referral retrieved successfully
 */
router.get('/:code', referralController.getReferralByCode);

// Routes requiring authentication
router.use(authenticate);

/**
 * @swagger
 * /api/referrals:
 *   get:
 *     summary: Get user's referrals
 *     tags: [Referrals]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Referrals retrieved successfully
 */
router.get('/', referralController.getReferrals);

/**
 * @swagger
 * /api/referrals/{id}:
 *   get:
 *     summary: Get referral by ID
 *     tags: [Referrals]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Referral retrieved successfully
 */
router.get('/:id', referralController.getReferral);

export default router;
