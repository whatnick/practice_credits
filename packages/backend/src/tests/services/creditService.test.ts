import { creditService } from '../../services/creditService';
import fs from 'fs';
import path from 'path';

// Mock the database module
jest.mock('../../models/database', () => ({
  database: {
    get: jest.fn(),
    all: jest.fn(),
    run: jest.fn(),
    initialize: jest.fn(),
    close: jest.fn(),
  },
}));

// Get the mocked database after mocking
const { database: mockDatabase } = require('../../models/database');

describe('CreditService', () => {
  const testDbPath = path.join(__dirname, '../../data/test.db');

  beforeEach(async () => {
    process.env.NODE_ENV = 'test';

    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(async () => {
    jest.clearAllMocks();

    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  describe('addCredits', () => {
    test('should add credits for valid activity', async () => {
      const userId = 'test-user-123';
      const request = {
        activityId: 'vacuum',
        credits: 15,
        notes: 'Test vacuum',
      };

      // Mock database responses
      mockDatabase.get
        .mockResolvedValueOnce({
          // Activity lookup
          id: request.activityId,
          name: 'Vacuuming',
          base_credits: 10,
          is_active: 1,
        })
        .mockResolvedValueOnce({
          // Transaction lookup after insert
          id: expect.any(String),
          user_id: userId,
          activity_id: request.activityId,
          activity_name: 'Vacuuming',
          credits: request.credits,
          type: 'earn',
          description: 'Credit earned',
          notes: request.notes,
          created_at: expect.any(String),
          updated_at: expect.any(String),
        });

      mockDatabase.run.mockResolvedValue(undefined);

      const result = await creditService.addCredits(userId, request);

      expect(result).toBeDefined();
      expect(result.credits).toBe(request.credits);
      expect(result.activityName).toBe('Vacuuming');
      expect(mockDatabase.run).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO credit_transactions'),
        expect.arrayContaining([
          expect.any(String),
          userId,
          request.activityId,
          request.credits,
          'earn',
        ]),
      );
    });

    test('should throw error for invalid activity', async () => {
      const userId = 'test-user-123';
      const request = {
        activityId: 'invalid-activity',
        credits: 15,
        notes: 'Test invalid activity',
      };

      mockDatabase.get.mockResolvedValue(null); // Activity not found

      await expect(creditService.addCredits(userId, request)).rejects.toThrow('Activity not found');
    });

    test('should use base credits when not specified', async () => {
      const userId = 'test-user-123';
      const request = {
        activityId: 'vacuum',
        credits: 0, // Will use base credits
        notes: 'Test base credits',
      };

      mockDatabase.get
        .mockResolvedValueOnce({
          id: request.activityId,
          name: 'Vacuuming',
          base_credits: 25,
          is_active: 1,
        })
        .mockResolvedValueOnce({
          // Transaction lookup after insert
          id: expect.any(String),
          user_id: userId,
          activity_id: request.activityId,
          activity_name: 'Vacuuming',
          credits: 25, // Should use base credits
          type: 'earn',
          description: 'Credit earned',
          notes: request.notes,
          created_at: expect.any(String),
          updated_at: expect.any(String),
        });

      mockDatabase.run.mockResolvedValue(undefined);

      const result = await creditService.addCredits(userId, request);

      expect(result.credits).toBe(25); // Should use base_credits
    });
  });

  describe('getUserBalance', () => {
    test('should return user balance', async () => {
      const userId = 'test-user-123';

      mockDatabase.get
        .mockResolvedValueOnce(null) // No existing balance record
        .mockResolvedValueOnce({ total: 50 }) // Total earned
        .mockResolvedValueOnce({ total: 20 }); // Total spent

      mockDatabase.run.mockResolvedValue(undefined); // Balance insert

      const balance = await creditService.getUserBalance(userId);

      expect(balance).toEqual({
        userId: userId,
        totalEarned: 50,
        totalSpent: 20,
        currentBalance: 30,
        lastUpdated: expect.any(Date),
      });

      expect(mockDatabase.get).toHaveBeenCalledTimes(3);
      expect(mockDatabase.get).toHaveBeenCalledWith(
        expect.stringContaining('SUM(credits)'),
        expect.arrayContaining([userId]),
      );
    });

    test('should handle user with no transactions', async () => {
      const userId = 'new-user-123';

      mockDatabase.get
        .mockResolvedValueOnce(null) // No existing balance record
        .mockResolvedValueOnce({ total: 0 }) // No earnings
        .mockResolvedValueOnce({ total: 0 }); // No spending

      mockDatabase.run.mockResolvedValue(undefined); // Balance insert

      const balance = await creditService.getUserBalance(userId);

      expect(balance).toEqual({
        userId: userId,
        totalEarned: 0,
        totalSpent: 0,
        currentBalance: 0,
        lastUpdated: expect.any(Date),
      });
    });
  });

  describe('getUserTransactions', () => {
    test('should return user transactions with pagination', async () => {
      const userId = 'test-user-123';
      const mockTransactions = [
        {
          id: 'trans-1',
          user_id: userId,
          activity_id: 'vacuum',
          activity_name: 'Vacuuming',
          credits: 15,
          type: 'earn',
          description: 'Test transaction',
          notes: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: 'trans-2',
          user_id: userId,
          activity_id: 'homework',
          activity_name: 'Homework',
          credits: 20,
          type: 'earn',
          description: 'Test transaction',
          notes: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ];

      mockDatabase.all.mockResolvedValue(mockTransactions);

      const result = await creditService.getUserTransactions(userId, 10, 0);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('trans-1');
      expect(mockDatabase.all).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        expect.arrayContaining([userId, 10, 0]),
      );
    });
  });
});
