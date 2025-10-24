import { generateReferralCode, calculatePercentage, calculateCommission, isValidEmail } from '@/utils/helpers';

describe('Helper Functions', () => {
  describe('generateReferralCode', () => {
    it('should generate a referral code of length 8', () => {
      const code = generateReferralCode();
      expect(code).toHaveLength(8);
      expect(code).toMatch(/^[A-Z0-9]+$/);
    });

    it('should generate unique codes', () => {
      const codes = new Set();
      for (let i = 0; i < 100; i++) {
        codes.add(generateReferralCode());
      }
      expect(codes.size).toBe(100);
    });
  });

  describe('calculatePercentage', () => {
    it('should calculate percentage correctly', () => {
      expect(calculatePercentage(25, 100)).toBe(25);
      expect(calculatePercentage(1, 3)).toBe(33.33);
      expect(calculatePercentage(0, 100)).toBe(0);
    });

    it('should handle zero total', () => {
      expect(calculatePercentage(10, 0)).toBe(0);
    });
  });

  describe('calculateCommission', () => {
    it('should calculate percentage commission', () => {
      expect(calculateCommission(100, 10, 'percentage')).toBe(10);
      expect(calculateCommission(200, 5, 'percentage')).toBe(10);
    });

    it('should return fixed commission', () => {
      expect(calculateCommission(100, 25, 'fixed')).toBe(25);
      expect(calculateCommission(200, 25, 'fixed')).toBe(25);
    });
  });

  describe('isValidEmail', () => {
    it('should validate correct emails', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name@domain.co.uk')).toBe(true);
      expect(isValidEmail('user+tag@example.org')).toBe(true);
    });

    it('should reject invalid emails', () => {
      expect(isValidEmail('invalid-email')).toBe(false);
      expect(isValidEmail('@example.com')).toBe(false);
      expect(isValidEmail('test@')).toBe(false);
      expect(isValidEmail('')).toBe(false);
    });
  });
});
