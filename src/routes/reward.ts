import express from 'express';
import { rewardController } from '@/controllers/rewardController';
import { authenticate } from '@/middleware/auth';

const router = express.Router();

// All reward routes require authentication
router.use(authenticate);

/**
 * @swagger
 * /api/rewards:
 *   get:
 *     summary: Get user's rewards
 *     tags: [Rewards]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Rewards retrieved successfully
 */
router.get('/', rewardController.getRewards);

/**
 * @swagger
 * /api/rewards/{id}:
 *   get:
 *     summary: Get reward by ID
 *     tags: [Rewards]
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
 *         description: Reward retrieved successfully
 */
router.get('/:id', rewardController.getReward);

/**
 * @swagger
 * /api/rewards/{id}/claim:
 *   post:
 *     summary: Claim reward
 *     tags: [Rewards]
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
 *         description: Reward claimed successfully
 */
router.post('/:id/claim', rewardController.claimReward);

export default router;
