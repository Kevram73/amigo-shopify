import crypto from 'crypto';

// Generate random string
export const generateRandomString = (length: number = 8): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Generate referral code
export const generateReferralCode = (): string => {
  return generateRandomString(8);
};

// Generate secure token
export const generateSecureToken = (length: number = 32): string => {
  return crypto.randomBytes(length).toString('hex');
};

// Hash string
export const hashString = (str: string): string => {
  return crypto.createHash('sha256').update(str).digest('hex');
};

// Generate UUID
export const generateUUID = (): string => {
  return crypto.randomUUID();
};

// Format currency
export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount);
};

// Format date
export const formatDate = (date: Date, format: string = 'YYYY-MM-DD'): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day);
};

// Calculate percentage
export const calculatePercentage = (value: number, total: number): number => {
  if (total === 0) return 0;
  return Math.round((value / total) * 100 * 100) / 100; // Round to 2 decimal places
};

// Calculate commission
export const calculateCommission = (orderValue: number, commissionRate: number, type: 'percentage' | 'fixed'): number => {
  if (type === 'percentage') {
    return (orderValue * commissionRate) / 100;
  }
  return commissionRate;
};

// Validate email
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Validate phone number
export const isValidPhone = (phone: string): boolean => {
  const phoneRegex = /^\+?[\d\s\-\(\)]+$/;
  return phoneRegex.test(phone);
};

// Sanitize string
export const sanitizeString = (str: string): string => {
  return str.trim().replace(/[<>]/g, '');
};

// Generate deep link
export const generateDeepLink = (baseUrl: string, path: string, params: Record<string, any> = {}): string => {
  const url = new URL(path, baseUrl);
  Object.keys(params).forEach(key => {
    url.searchParams.set(key, params[key]);
  });
  return url.toString();
};

// Parse referral link
export const parseReferralLink = (url: string): { referralCode?: string; campaignId?: string } => {
  try {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/');
    const referralCode = pathParts[pathParts.length - 1];
    
    return {
      referralCode: referralCode.length === 8 ? referralCode : undefined,
      campaignId: urlObj.searchParams.get('campaign') || undefined
    };
  } catch (error) {
    return {};
  }
};

// Calculate spin wheel result
export const calculateSpinWheelResult = (segments: Array<{ probability: number; value: any }>): any => {
  const totalProbability = segments.reduce((sum, segment) => sum + segment.probability, 0);
  const random = Math.random() * totalProbability;
  
  let currentProbability = 0;
  for (const segment of segments) {
    currentProbability += segment.probability;
    if (random <= currentProbability) {
      return segment.value;
    }
  }
  
  // Fallback to last segment
  return segments[segments.length - 1].value;
};

// Calculate pyramid level
export const calculatePyramidLevel = (totalReferrals: number, levels: Array<{ requiredReferrals: number }>): number => {
  let currentLevel = 0;
  for (const level of levels) {
    if (totalReferrals >= level.requiredReferrals) {
      currentLevel = level.requiredReferrals;
    } else {
      break;
    }
  }
  return currentLevel;
};

// Generate QR code data
export const generateQRCodeData = (referralCode: string, baseUrl: string): string => {
  return `${baseUrl}/ref/${referralCode}`;
};

// Validate Shopify webhook
export const validateShopifyWebhook = (body: string, hmac: string, secret: string): boolean => {
  const calculatedHmac = crypto
    .createHmac('sha256', secret)
    .update(body, 'utf8')
    .digest('base64');
  
  return crypto.timingSafeEqual(
    Buffer.from(hmac, 'base64'),
    Buffer.from(calculatedHmac, 'base64')
  );
};

// Sleep function
export const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

// Retry function
export const retry = async <T>(
  fn: () => Promise<T>,
  maxAttempts: number = 3,
  delay: number = 1000
): Promise<T> => {
  let lastError: Error;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (attempt === maxAttempts) {
        throw lastError;
      }
      await sleep(delay * attempt);
    }
  }
  
  throw lastError!;
};
