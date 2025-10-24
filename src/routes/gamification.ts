import express from 'express';
import { gamificationController } from '@/controllers/gamificationController';
import { authenticate, requireCustomer } from '@/middleware/auth';

const router = express.Router();

// All gamification routes require authentication
router.use(authenticate);
router.use(requireCustomer);

/**
 * @swagger
 * /api/gamification/spin-wheel:
 *   post:
 *     summary: Play spin wheel game
 *     tags: [Gamification]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - campaignId
 *             properties:
 *               campaignId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Spin wheel result
 */
router.post('/spin-wheel', gamificationController.playSpinWheel);

/**
 * @swagger
 * /api/gamification/pyramid/check:
 *   post:
 *     summary: Check pyramid level status
 *     tags: [Gamification]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - campaignId
 *             properties:
 *               campaignId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Pyramid level status
 */
router.post('/pyramid/check', gamificationController.checkPyramidLevel);

/**
 * @swagger
 * /api/gamification/status:
 *   get:
 *     summary: Get gamification status
 *     tags: [Gamification]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: campaignId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Gamification status retrieved
 */
router.get('/status', gamificationController.getStatus);

/**
 * @swagger
 * /api/gamification/leaderboard:
 *   get:
 *     summary: Get campaign leaderboard
 *     tags: [Gamification]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: campaignId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: limit
 *         schema:
 *           type: number
 *           default: 10
 *     responses:
 *       200:
 *         description: Leaderboard retrieved
 */
router.get('/leaderboard', gamificationController.getLeaderboard);

export default router;
