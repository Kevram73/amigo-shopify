import { User } from '@/models/User';
import bcrypt from 'bcryptjs';

describe('User Model', () => {
  describe('User Creation', () => {
    it('should create a new user with valid data', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      };

      const user = await User.create(userData);

      expect(user.email).toBe('test@example.com');
      expect(user.firstName).toBe('John');
      expect(user.lastName).toBe('Doe');
      expect(user.isActive).toBe(true);
      expect(user.emailVerified).toBe(false);
      expect(user.password).not.toBe('password123'); // Should be hashed
    });

    it('should hash password before saving', async () => {
      const userData = {
        email: 'test2@example.com',
        password: 'password123',
        firstName: 'Jane',
        lastName: 'Doe'
      };

      const user = await User.create(userData);
      const isPasswordHashed = await bcrypt.compare('password123', user.password);
      
      expect(isPasswordHashed).toBe(true);
    });

    it('should not allow duplicate emails', async () => {
      const userData = {
        email: 'duplicate@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      };

      await User.create(userData);
      
      await expect(User.create(userData)).rejects.toThrow();
    });
  });

  describe('User Methods', () => {
    let user: any;

    beforeEach(async () => {
      user = await User.create({
        email: 'methods@example.com',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User'
      });
    });

    it('should compare password correctly', async () => {
      const isValid = await user.comparePassword('password123');
      const isInvalid = await user.comparePassword('wrongpassword');
      
      expect(isValid).toBe(true);
      expect(isInvalid).toBe(false);
    });

    it('should update last login', async () => {
      const beforeLogin = user.lastLogin;
      await user.updateLastLogin();
      
      expect(user.lastLogin).not.toBe(beforeLogin);
      expect(user.lastLogin).toBeInstanceOf(Date);
    });
  });

  describe('User Static Methods', () => {
    beforeEach(async () => {
      await User.create({
        email: 'static@example.com',
        password: 'password123',
        firstName: 'Static',
        lastName: 'User'
      });
    });

    it('should find user by email', async () => {
      const user = await User.findByEmail('static@example.com');
      
      expect(user).toBeDefined();
      expect(user?.email).toBe('static@example.com');
    });

    it('should find active users', async () => {
      const activeUsers = await User.findActive();
      
      expect(activeUsers.length).toBeGreaterThan(0);
      expect(activeUsers.every(user => user.isActive)).toBe(true);
    });
  });

  describe('User Validation', () => {
    it('should require email', async () => {
      await expect(User.create({
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      })).rejects.toThrow();
    });

    it('should require valid email format', async () => {
      await expect(User.create({
        email: 'invalid-email',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe'
      })).rejects.toThrow();
    });

    it('should require password', async () => {
      await expect(User.create({
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe'
      })).rejects.toThrow();
    });

    it('should require minimum password length', async () => {
      await expect(User.create({
        email: 'test@example.com',
        password: '123',
        firstName: 'John',
        lastName: 'Doe'
      })).rejects.toThrow();
    });
  });
});
