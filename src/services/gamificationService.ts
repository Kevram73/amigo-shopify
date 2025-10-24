import { Campaign } from '@/models/Campaign';
import { Customer } from '@/models/Customer';
import { Reward } from '@/models/Reward';
import { calculateSpinWheelResult, calculatePyramidLevel } from '@/utils/helpers';
import { logger } from '@/utils/logger';

export class GamificationService {
  /**
   * Process spin wheel game
   */
  static async processSpinWheel(customerId: string, campaignId: string): Promise<any> {
    try {
      const campaign = await Campaign.findById(campaignId);
      if (!campaign || !campaign.gamification?.spinWheel?.isEnabled) {
        throw new Error('Spin wheel not enabled for this campaign');
      }

      const customer = await Customer.findById(customerId);
      if (!customer) {
        throw new Error('Customer not found');
      }

      const segments = campaign.gamification.spinWheel.segments;
      if (!segments || segments.length === 0) {
        throw new Error('No spin wheel segments configured');
      }

      // Calculate result
      const result = calculateSpinWheelResult(segments);
      
      // Create reward if applicable
      let reward = null;
      if (result.type !== 'none' && result.value > 0) {
        reward = await Reward.create({
          customer: customerId,
          campaign: campaignId,
          type: 'spin_wheel',
          amount: result.value,
          currency: 'USD', // Default currency, should be from campaign settings
          status: 'available',
          description: `Spin wheel reward: ${result.label}`,
          metadata: {
            spinResult: result,
            spinDate: new Date()
          }
        });

        // Update customer stats
        await customer.addReward(result.value);
      }

      logger.info('Spin wheel processed', { 
        customerId, 
        campaignId, 
        result,
        rewardId: reward?._id 
      });

      return {
        result,
        reward,
        message: reward ? 'Congratulations! You won a reward!' : 'Better luck next time!'
      };
    } catch (error) {
      logger.error('Error processing spin wheel', error);
      throw error;
    }
  }

  /**
   * Check and update pyramid levels
   */
  static async updatePyramidLevel(customerId: string, campaignId: string): Promise<any> {
    try {
      const campaign = await Campaign.findById(campaignId);
      if (!campaign || !campaign.gamification?.pyramid?.isEnabled) {
        throw new Error('Pyramid system not enabled for this campaign');
      }

      const customer = await Customer.findById(customerId);
      if (!customer) {
        throw new Error('Customer not found');
      }

      const levels = campaign.gamification.pyramid.levels;
      if (!levels || levels.length === 0) {
        throw new Error('No pyramid levels configured');
      }

      // Calculate current level
      const currentLevel = calculatePyramidLevel(customer.totalReferrals, levels);
      
      // Check if customer has achieved a new level
      const existingRewards = await Reward.find({
        customer: customerId,
        campaign: campaignId,
        type: 'pyramid_level'
      });

      const achievedLevels = existingRewards.map(r => r.metadata?.level || 0);
      const maxAchievedLevel = Math.max(...achievedLevels, 0);

      if (currentLevel > maxAchievedLevel) {
        // Find the level configuration
        const levelConfig = levels.find(l => l.requiredReferrals === currentLevel);
        if (levelConfig) {
          // Create reward for new level
          const reward = await Reward.create({
            customer: customerId,
            campaign: campaignId,
            type: 'pyramid_level',
            amount: levelConfig.reward.value,
            currency: levelConfig.reward.currency || 'USD',
            status: 'available',
            description: `Pyramid level ${currentLevel} reward`,
            metadata: {
              level: currentLevel,
              requiredReferrals: levelConfig.requiredReferrals,
              achievedAt: new Date()
            }
          });

          logger.info('Pyramid level achieved', { 
            customerId, 
            campaignId, 
            level: currentLevel,
            rewardId: reward._id 
          });

          return {
            level: currentLevel,
            reward,
            message: `Congratulations! You've reached pyramid level ${currentLevel}!`
          };
        }
      }

      return {
        level: currentLevel,
        message: `Current pyramid level: ${currentLevel}`
      };
    } catch (error) {
      logger.error('Error updating pyramid level', error);
      throw error;
    }
  }

  /**
   * Get customer gamification status
   */
  static async getGamificationStatus(customerId: string, campaignId: string): Promise<any> {
    try {
      const campaign = await Campaign.findById(campaignId);
      if (!campaign) {
        throw new Error('Campaign not found');
      }

      const customer = await Customer.findById(customerId);
      if (!customer) {
        throw new Error('Customer not found');
      }

      const status = {
        customer: {
          id: customer._id,
          totalReferrals: customer.totalReferrals,
          totalRewards: customer.totalRewards
        },
        campaign: {
          id: campaign._id,
          name: campaign.name,
          type: campaign.type
        },
        gamification: {
          spinWheel: {
            enabled: campaign.gamification?.spinWheel?.isEnabled || false,
            segments: campaign.gamification?.spinWheel?.segments || []
          },
          pyramid: {
            enabled: campaign.gamification?.pyramid?.isEnabled || false,
            levels: campaign.gamification?.pyramid?.levels || [],
            currentLevel: 0
          }
        }
      };

      // Calculate current pyramid level if enabled
      if (status.gamification.pyramid.enabled) {
        status.gamification.pyramid.currentLevel = calculatePyramidLevel(
          customer.totalReferrals, 
          status.gamification.pyramid.levels
        );
      }

      return status;
    } catch (error) {
      logger.error('Error getting gamification status', error);
      throw error;
    }
  }

  /**
   * Get leaderboard for campaign
   */
  static async getLeaderboard(campaignId: string, limit: number = 10): Promise<any> {
    try {
      const campaign = await Campaign.findById(campaignId);
      if (!campaign) {
        throw new Error('Campaign not found');
      }

      // Get top referrers for this campaign
      const topReferrers = await Customer.findTopReferrers(campaign.merchant.toString(), limit);

      const leaderboard = topReferrers.map((customer, index) => ({
        rank: index + 1,
        customer: {
          id: customer._id,
          firstName: customer.firstName,
          lastName: customer.lastName,
          email: customer.email,
          avatar: customer.avatar
        },
        stats: {
          totalReferrals: customer.totalReferrals,
          totalRewards: customer.totalRewards,
          totalSpent: customer.totalSpent
        }
      }));

      return {
        campaign: {
          id: campaign._id,
          name: campaign.name
        },
        leaderboard,
        totalParticipants: topReferrers.length
      };
    } catch (error) {
      logger.error('Error getting leaderboard', error);
      throw error;
    }
  }

  /**
   * Process gamification triggers
   */
  static async processTriggers(customerId: string, campaignId: string, triggerType: string): Promise<any> {
    try {
      const results = [];

      // Check pyramid level updates
      const pyramidResult = await this.updatePyramidLevel(customerId, campaignId);
      if (pyramidResult.reward) {
        results.push(pyramidResult);
      }

      // Other gamification triggers can be added here
      // e.g., milestone rewards, streak bonuses, etc.

      return {
        triggers: results,
        message: results.length > 0 ? 'New rewards unlocked!' : 'No new rewards at this time'
      };
    } catch (error) {
      logger.error('Error processing gamification triggers', error);
      throw error;
    }
  }
}
