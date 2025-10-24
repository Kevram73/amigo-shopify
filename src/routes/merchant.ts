import express from 'express';
import { merchantController } from '@/controllers/merchantController';
import { authenticate, requireMerchant } from '@/middleware/auth';

const router = express.Router();

// All merchant routes require authentication
router.use(authenticate);
router.use(requireMerchant);

/**
 * @swagger
 * /api/merchants/profile:
 *   get:
 *     summary: Get merchant profile
 *     tags: [Merchants]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Merchant profile retrieved successfully
 */
router.get('/profile', merchantController.getProfile);

/**
 * @swagger
 * /api/merchants/profile:
 *   put:
 *     summary: Update merchant profile
 *     tags: [Merchants]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Merchant profile updated successfully
 */
router.put('/profile', merchantController.updateProfile);

/**
 * @swagger
 * /api/merchants/settings:
 *   get:
 *     summary: Get merchant settings
 *     tags: [Merchants]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Merchant settings retrieved successfully
 */
router.get('/settings', merchantController.getSettings);

/**
 * @swagger
 * /api/merchants/settings:
 *   put:
 *     summary: Update merchant settings
 *     tags: [Merchants]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Merchant settings updated successfully
 */
router.put('/settings', merchantController.updateSettings);

/**
 * @swagger
 * /api/merchants/dashboard:
 *   get:
 *     summary: Get merchant dashboard data
 *     tags: [Merchants]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard data retrieved successfully
 */
router.get('/dashboard', merchantController.getDashboard);

export default router;
