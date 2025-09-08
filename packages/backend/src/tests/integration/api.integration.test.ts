import request from 'supertest';
import express from 'express';
import { Database } from '../../models/database';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Load test environment
dotenv.config();

// Import the simple server for integration testing
const createTestApp = () => {
  const app = express();
  app.use(express.json());

  // Basic health endpoint
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  return app;
};

describe('API Integration Tests', () => {
  let app: express.Application;
  let database: Database;
  const testDbPath = path.join(__dirname, '../../data/integration-test.db');

  beforeAll(async () => {
    // Clean up any existing test database
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }

    // Set test environment
    process.env.DATABASE_URL = testDbPath;
    process.env.NODE_ENV = 'test';

    // Initialize database
    database = new Database();
    await database.initialize();

    app = createTestApp();
  });

  afterAll(async () => {
    if (database) {
      await database.close();
    }

    // Clean up test database
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  describe('Health Check', () => {
    test('GET /health should return 200', async () => {
      const response = await request(app).get('/health').expect(200);

      expect(response.body).toEqual({ status: 'ok' });
    });
  });

  describe('Database Integration', () => {
    test('should have initialized with default data', async () => {
      const activities = await database.all('SELECT * FROM activities WHERE is_active = 1');
      const categories = await database.all(
        'SELECT * FROM spending_categories WHERE is_active = 1',
      );

      expect(activities.length).toBeGreaterThan(0);
      expect(categories.length).toBeGreaterThan(0);

      // Check for specific activities
      const vacuum = activities.find((a) => a.id === 'vacuum');
      expect(vacuum).toBeDefined();
      expect(vacuum.name).toBe('Vacuuming');

      // Check for specific categories
      const meals = categories.find((c) => c.id === 'meals');
      expect(meals).toBeDefined();
      expect(meals.name).toBe('Meals & Treats');
    });

    test('should handle credit transactions', async () => {
      const userId = 'integration-test-user-' + Date.now();
      const activityId = 'vacuum';

      // Insert test user
      await database.run(
        'INSERT INTO users (id, google_id, email, name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          userId,
          'google-integration-' + Date.now(),
          `integration-${Date.now()}@test.com`,
          'Integration User',
          'user',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      // Add credit transaction
      const transactionId = 'integration-trans-' + Date.now();
      await database.run(
        'INSERT INTO credit_transactions (id, user_id, activity_id, activity_name, credits, type, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          transactionId,
          userId,
          activityId,
          'Test Activity',
          20,
          'earn',
          'Integration test vacuum',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      // Verify transaction was created
      const transaction = await database.get('SELECT * FROM credit_transactions WHERE id = ?', [
        transactionId,
      ]);

      expect(transaction).toBeDefined();
      expect(transaction.user_id).toBe(userId);
      expect(transaction.credits).toBe(20);
      expect(transaction.type).toBe('earn');
    });

    test('should handle spending transactions', async () => {
      const userId = 'spending-test-user-' + Date.now();
      const categoryId = 'meals';

      // Insert test user
      await database.run(
        'INSERT INTO users (id, google_id, email, name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          userId,
          'google-spending-' + Date.now(),
          `spending-${Date.now()}@test.com`,
          'Spending User',
          'user',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      // Add spending transaction
      const spendingId = 'integration-spend-' + Date.now();
      await database.run(
        'INSERT INTO spending_transactions (id, user_id, category_id, category_name, credits, description, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          spendingId,
          userId,
          categoryId,
          'Meals & Treats',
          25,
          'Integration test meal',
          'pending',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      // Verify spending transaction was created
      const spending = await database.get('SELECT * FROM spending_transactions WHERE id = ?', [
        spendingId,
      ]);

      expect(spending).toBeDefined();
      expect(spending.user_id).toBe(userId);
      expect(spending.credits).toBe(25);
      expect(spending.status).toBe('pending');
    });

    test('should maintain data integrity with foreign keys', async () => {
      // Try to insert a transaction with invalid activity_id
      const userId = 'fk-test-user-' + Date.now();

      await database.run(
        'INSERT INTO users (id, google_id, email, name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          userId,
          'google-fk-' + Date.now(),
          `fk-${Date.now()}@test.com`,
          'FK User',
          'user',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      // This should fail due to foreign key constraint
      await expect(
        database.run(
          'INSERT INTO credit_transactions (id, user_id, activity_id, activity_name, credits, type, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [
            'fk-trans-1',
            userId,
            'invalid-activity-id',
            'Invalid Activity',
            10,
            'earn',
            new Date().toISOString(),
            new Date().toISOString(),
          ],
        ),
      ).rejects.toThrow();
    });
  });

  describe('Balance Calculations', () => {
    test('should correctly calculate user balance', async () => {
      const userId = 'balance-calc-user-' + Date.now();
      const activityId = 'homework';

      // Insert test user
      await database.run(
        'INSERT INTO users (id, google_id, email, name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          userId,
          'google-balance-calc-' + Date.now(),
          `balance-calc-${Date.now()}@test.com`,
          'Balance User',
          'user',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      // Add some earnings
      await database.run(
        'INSERT INTO credit_transactions (id, user_id, activity_id, activity_name, credits, type, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          'earn-' + Date.now() + '-1',
          userId,
          activityId,
          'Homework',
          30,
          'earn',
          'Homework session 1',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      await database.run(
        'INSERT INTO credit_transactions (id, user_id, activity_id, activity_name, credits, type, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          'earn-' + Date.now() + '-2',
          userId,
          activityId,
          'Homework',
          25,
          'earn',
          'Homework session 2',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      // Add some spending
      await database.run(
        'INSERT INTO credit_transactions (id, user_id, activity_id, activity_name, credits, type, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          'spend-' + Date.now(),
          userId,
          null,
          'Books',
          20,
          'spend',
          'Book purchase',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      // Calculate balance
      const earned = await database.get(
        'SELECT COALESCE(SUM(credits), 0) as total FROM credit_transactions WHERE user_id = ? AND type = ?',
        [userId, 'earn'],
      );

      const spent = await database.get(
        'SELECT COALESCE(SUM(credits), 0) as total FROM credit_transactions WHERE user_id = ? AND type = ?',
        [userId, 'spend'],
      );

      expect(earned.total).toBe(55); // 30 + 25
      expect(spent.total).toBe(20);

      const balance = earned.total - spent.total;
      expect(balance).toBe(35);
    });
  });
});
