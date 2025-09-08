import { Database } from '../../models/database';
import fs from 'fs';
import path from 'path';

describe('Database', () => {
  let database: Database;
  const testDbPath = path.join(__dirname, '../../data/test.db');

  beforeEach(async () => {
    // Clean up any existing test database
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }

    // Set test environment
    process.env.DATABASE_URL = testDbPath;
    process.env.NODE_ENV = 'test';

    database = new Database();
    await database.initialize();
  });

  afterEach(async () => {
    if (database) {
      await database.close();
    }

    // Clean up test database
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  describe('Database Initialization', () => {
    test('should create database and tables successfully', async () => {
      // Database should be initialized without errors
      expect(database).toBeDefined();

      // Check if tables exist
      const tables = await database.all(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name NOT LIKE 'sqlite_%'
        ORDER BY name
      `);

      const tableNames = tables.map((t) => t.name);
      expect(tableNames).toContain('users');
      expect(tableNames).toContain('activities');
      expect(tableNames).toContain('credit_transactions');
      expect(tableNames).toContain('spending_categories');
      expect(tableNames).toContain('spending_transactions');
      expect(tableNames).toContain('user_balances');
    });

    test('should insert default data', async () => {
      const activities = await database.all('SELECT * FROM activities');
      const categories = await database.all('SELECT * FROM spending_categories');

      expect(activities.length).toBeGreaterThan(0);
      expect(categories.length).toBeGreaterThan(0);
    });

    test('should have proper foreign key constraints', async () => {
      // Try to insert a credit transaction with invalid activity_id
      await expect(
        database.run(
          'INSERT INTO credit_transactions (id, user_id, activity_id, credits, type, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            'test-1',
            'user-1',
            'invalid-activity',
            10,
            'earn',
            new Date().toISOString(),
            new Date().toISOString(),
          ],
        ),
      ).rejects.toThrow();
    });
  });

  describe('Basic Database Operations', () => {
    test('should insert and retrieve data', async () => {
      const testId = 'test-user-' + Date.now() + '-1';
      const testEmail = `test-${Date.now()}-1@example.com`;

      await database.run(
        'INSERT INTO users (id, google_id, email, name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          testId,
          'google-' + Date.now(),
          testEmail,
          'Test User',
          'user',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      const user = await database.get('SELECT * FROM users WHERE id = ?', [testId]);

      expect(user).toBeDefined();
      expect(user.id).toBe(testId);
      expect(user.email).toBe(testEmail);
      expect(user.name).toBe('Test User');
    });

    test('should handle transactions', async () => {
      const userId = 'transaction-test-user-' + Date.now();
      const activityId = 'vacuum'; // Should exist from default data

      // Insert user
      await database.run(
        'INSERT INTO users (id, google_id, email, name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          userId,
          'google-trans-' + Date.now(),
          `trans-${Date.now()}@example.com`,
          'Transaction User',
          'user',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      // Insert credit transaction
      const transactionId = 'trans-' + Date.now();
      await database.run(
        'INSERT INTO credit_transactions (id, user_id, activity_id, activity_name, credits, type, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          transactionId,
          userId,
          activityId,
          'Vacuuming',
          15,
          'earn',
          'Test vacuum credit',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      const transaction = await database.get('SELECT * FROM credit_transactions WHERE id = ?', [
        transactionId,
      ]);

      expect(transaction).toBeDefined();
      expect(transaction.user_id).toBe(userId);
      expect(transaction.credits).toBe(15);
      expect(transaction.type).toBe('earn');
    });
  });

  describe('Database Triggers', () => {
    test('should automatically update user balance when credits are added', async () => {
      const userId = 'balance-test-user-' + Date.now();
      const activityId = 'vacuum';

      // Insert user
      await database.run(
        'INSERT INTO users (id, google_id, email, name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          userId,
          'google-balance-' + Date.now(),
          `balance-${Date.now()}@example.com`,
          'Balance User',
          'user',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      // Check initial balance
      let balance = await database.get('SELECT * FROM user_balances WHERE user_id = ?', [userId]);
      if (!balance) {
        // Initialize balance if it doesn't exist
        await database.run(
          'INSERT INTO user_balances (user_id, total_earned, total_spent, current_balance, last_updated) VALUES (?, ?, ?, ?, ?)',
          [userId, 0, 0, 0, new Date().toISOString()],
        );
        balance = await database.get('SELECT * FROM user_balances WHERE user_id = ?', [userId]);
      }

      expect(balance.current_balance).toBe(0);

      // Add credits
      await database.run(
        'INSERT INTO credit_transactions (id, user_id, activity_id, activity_name, credits, type, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          'balance-trans-' + Date.now(),
          userId,
          activityId,
          'Vacuuming',
          20,
          'earn',
          'Test balance update',
          new Date().toISOString(),
          new Date().toISOString(),
        ],
      );

      // Check updated balance (trigger should update this)
      const updatedBalance = await database.get('SELECT * FROM user_balances WHERE user_id = ?', [
        userId,
      ]);
      expect(updatedBalance.total_earned).toBe(20);
      expect(updatedBalance.current_balance).toBe(20);
    });
  });
});
