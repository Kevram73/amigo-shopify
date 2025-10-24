import express from 'express';
import { campaignController } from '@/controllers/campaignController';
import { authenticate, requireMerchant } from '@/middleware/auth';

const router = express.Router();

// All campaign routes require authentication
router.use(authenticate);
router.use(requireMerchant);

/**
 * @swagger
 * /api/campaigns:
 *   get:
 *     summary: Get all campaigns for merchant
 *     tags: [Campaigns]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Campaigns retrieved successfully
 */
router.get('/', campaignController.getCampaigns);

/**
 * @swagger
 * /api/campaigns:
 *   post:
 *     summary: Create new campaign
 *     tags: [Campaigns]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Campaign created successfully
 */
router.post('/', campaignController.createCampaign);

/**
 * @swagger
 * /api/campaigns/{id}:
 *   get:
 *     summary: Get campaign by ID
 *     tags: [Campaigns]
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
 *         description: Campaign retrieved successfully
 */
router.get('/:id', campaignController.getCampaign);

/**
 * @swagger
 * /api/campaigns/{id}:
 *   put:
 *     summary: Update campaign
 *     tags: [Campaigns]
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
 *         description: Campaign updated successfully
 */
router.put('/:id', campaignController.updateCampaign);

/**
 * @swagger
 * /api/campaigns/{id}:
 *   delete:
 *     summary: Delete campaign
 *     tags: [Campaigns]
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
 *         description: Campaign deleted successfully
 */
router.delete('/:id', campaignController.deleteCampaign);

/**
 * @swagger
 * /api/campaigns/{id}/activate:
 *   post:
 *     summary: Activate campaign
 *     tags: [Campaigns]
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
 *         description: Campaign activated successfully
 */
router.post('/:id/activate', campaignController.activateCampaign);

/**
 * @swagger
 * /api/campaigns/{id}/pause:
 *   post:
 *     summary: Pause campaign
 *     tags: [Campaigns]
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
 *         description: Campaign paused successfully
 */
router.post('/:id/pause', campaignController.pauseCampaign);

export default router;
