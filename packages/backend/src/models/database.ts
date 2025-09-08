import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';
import { logger } from '../utils/logger';
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { pipeline } from 'stream';
import { promisify } from 'util';

export class Database {
  private db: sqlite3.Database | null = null;
  private dbPath: string;
  private s3Client: S3Client | null = null;
  private s3Bucket?: string;
  private s3Key?: string;
  private s3Enabled = false;

  constructor(dbPath: string = './data/practice_credits.db') {
    // If running in Lambda with S3-backed SQLite, prefer /tmp storage
    const envBucket = process.env.S3_DB_BUCKET;
    const envKey = process.env.S3_DB_KEY;
    if (envBucket && envKey) {
      this.s3Enabled = true;
      this.s3Bucket = envBucket;
      this.s3Key = envKey;
      // Lambda writable dir
      const filename = path.basename(dbPath || 'practice_credits.db');
      this.dbPath = path.posix.join('/tmp', filename);
      this.s3Client = new S3Client({});
    } else {
      this.dbPath = dbPath;
    }
  }

  async initialize(): Promise<void> {
    try {
      // Ensure data directory exists
      const dataDir = path.dirname(this.dbPath);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      // If S3 mode, attempt to download the DB to local path
      if (this.s3Enabled && this.s3Client && this.s3Bucket && this.s3Key) {
        await this.downloadFromS3IfExists();
      }

      this.db = new sqlite3.Database(this.dbPath);

      // Enable foreign keys
      await this.run('PRAGMA foreign_keys = ON');

      // Create tables
      await this.createTables();

      // Insert default data
      await this.insertDefaultData();

      logger.info('Database initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize database:', error);
      throw error;
    }
  }

  private async downloadFromS3IfExists(): Promise<void> {
    try {
      const res = await this.s3Client!.send(
        new GetObjectCommand({ Bucket: this.s3Bucket!, Key: this.s3Key! }),
      );
      const body: any = res.Body;
      if (!body) return;
      const streamPipeline = promisify(pipeline);
      await streamPipeline(body as NodeJS.ReadableStream, fs.createWriteStream(this.dbPath));
      logger.info(
        `Downloaded SQLite DB from s3://${this.s3Bucket}/${this.s3Key} to ${this.dbPath}`,
      );
    } catch (err: any) {
      // If object not found, start with empty DB (first run)
      const code = err?.$metadata?.httpStatusCode || err?.name;
      if (code === 404 || err?.name === 'NoSuchKey' || err?.Code === 'NoSuchKey') {
        logger.info('No existing DB found in S3; initializing a new database');
      } else {
        logger.error('Error downloading DB from S3', err);
        throw err;
      }
    }
  }

  private async uploadToS3(): Promise<void> {
    if (!this.s3Enabled || !this.s3Client || !this.s3Bucket || !this.s3Key) return;
    const body = fs.readFileSync(this.dbPath);
    await this.s3Client.send(
      new PutObjectCommand({ Bucket: this.s3Bucket, Key: this.s3Key, Body: body }),
    );
    logger.info(`Uploaded SQLite DB to s3://${this.s3Bucket}/${this.s3Key}`);
  }

  private async createTables(): Promise<void> {
    const tables = [
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        google_id TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        avatar TEXT,
        role TEXT NOT NULL CHECK (role IN ('admin', 'user')) DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Activities table
      `CREATE TABLE IF NOT EXISTS activities (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        icon TEXT NOT NULL,
        base_credits INTEGER NOT NULL,
        category TEXT NOT NULL CHECK (category IN ('household', 'education', 'extracurricular', 'entrepreneurial')),
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Spending categories table
      `CREATE TABLE IF NOT EXISTS spending_categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        icon TEXT NOT NULL,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Credit transactions table
      `CREATE TABLE IF NOT EXISTS credit_transactions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        activity_id TEXT,
        activity_name TEXT NOT NULL,
        credits INTEGER NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('earn', 'spend')),
        description TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        FOREIGN KEY (activity_id) REFERENCES activities (id) ON DELETE SET NULL
      )`,

      // Spending transactions table
      `CREATE TABLE IF NOT EXISTS spending_transactions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        category_name TEXT NOT NULL,
        credits INTEGER NOT NULL,
        description TEXT NOT NULL,
        notes TEXT,
        approved_by TEXT,
        approved_at DATETIME,
        status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        FOREIGN KEY (category_id) REFERENCES spending_categories (id) ON DELETE CASCADE,
        FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE SET NULL
      )`,

      // User balances view (materialized as trigger-updated table)
      `CREATE TABLE IF NOT EXISTS user_balances (
        user_id TEXT PRIMARY KEY,
        total_earned INTEGER DEFAULT 0,
        total_spent INTEGER DEFAULT 0,
        current_balance INTEGER DEFAULT 0,
        last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )`,

      // Auth sessions table
      `CREATE TABLE IF NOT EXISTS auth_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token TEXT UNIQUE NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )`,
    ];

    for (const table of tables) {
      await this.run(table);
    }

    // Create indexes for better performance
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_users_google_id ON users (google_id)',
      'CREATE INDEX IF NOT EXISTS idx_users_email ON users (email)',
      'CREATE INDEX IF NOT EXISTS idx_credit_transactions_user_id ON credit_transactions (user_id)',
      'CREATE INDEX IF NOT EXISTS idx_credit_transactions_created_at ON credit_transactions (created_at)',
      'CREATE INDEX IF NOT EXISTS idx_spending_transactions_user_id ON spending_transactions (user_id)',
      'CREATE INDEX IF NOT EXISTS idx_spending_transactions_status ON spending_transactions (status)',
      'CREATE INDEX IF NOT EXISTS idx_auth_sessions_token ON auth_sessions (token)',
      'CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires_at ON auth_sessions (expires_at)',
    ];

    for (const index of indexes) {
      await this.run(index);
    }

    // Create triggers to maintain user balances
    await this.createBalanceTriggers();
  }

  private async createBalanceTriggers(): Promise<void> {
    const triggers = [
      // Trigger for credit transactions insert
      `CREATE TRIGGER IF NOT EXISTS update_balance_on_credit_insert
       AFTER INSERT ON credit_transactions
       BEGIN
         INSERT OR REPLACE INTO user_balances (user_id, total_earned, total_spent, current_balance, last_updated)
         VALUES (
           NEW.user_id,
           COALESCE((SELECT SUM(credits) FROM credit_transactions WHERE user_id = NEW.user_id AND type = 'earn'), 0),
           COALESCE((SELECT SUM(credits) FROM credit_transactions WHERE user_id = NEW.user_id AND type = 'spend'), 0) +
           COALESCE((SELECT SUM(credits) FROM spending_transactions WHERE user_id = NEW.user_id AND status = 'approved'), 0),
           COALESCE((SELECT SUM(credits) FROM credit_transactions WHERE user_id = NEW.user_id AND type = 'earn'), 0) -
           COALESCE((SELECT SUM(credits) FROM credit_transactions WHERE user_id = NEW.user_id AND type = 'spend'), 0) -
           COALESCE((SELECT SUM(credits) FROM spending_transactions WHERE user_id = NEW.user_id AND status = 'approved'), 0),
           CURRENT_TIMESTAMP
         );
       END`,

      // Trigger for spending transactions status update
      `CREATE TRIGGER IF NOT EXISTS update_balance_on_spending_status_change
       AFTER UPDATE OF status ON spending_transactions
       WHEN NEW.status = 'approved' AND OLD.status != 'approved'
       BEGIN
         INSERT OR REPLACE INTO user_balances (user_id, total_earned, total_spent, current_balance, last_updated)
         VALUES (
           NEW.user_id,
           COALESCE((SELECT SUM(credits) FROM credit_transactions WHERE user_id = NEW.user_id AND type = 'earn'), 0),
           COALESCE((SELECT SUM(credits) FROM credit_transactions WHERE user_id = NEW.user_id AND type = 'spend'), 0) +
           COALESCE((SELECT SUM(credits) FROM spending_transactions WHERE user_id = NEW.user_id AND status = 'approved'), 0),
           COALESCE((SELECT SUM(credits) FROM credit_transactions WHERE user_id = NEW.user_id AND type = 'earn'), 0) -
           COALESCE((SELECT SUM(credits) FROM credit_transactions WHERE user_id = NEW.user_id AND type = 'spend'), 0) -
           COALESCE((SELECT SUM(credits) FROM spending_transactions WHERE user_id = NEW.user_id AND status = 'approved'), 0),
           CURRENT_TIMESTAMP
         );
       END`,
    ];

    for (const trigger of triggers) {
      await this.run(trigger);
    }
  }

  private async insertDefaultData(): Promise<void> {
    // Check if data already exists
    const activitiesCount = await this.get('SELECT COUNT(*) as count FROM activities');
    if (activitiesCount?.count > 0) {
      return; // Data already exists
    }

    // Insert default activities
    const activities = [
      {
        id: 'vacuum',
        name: 'Vacuuming',
        description: 'Clean the floors like mining dirt blocks!',
        icon: '🧹',
        base_credits: 5,
        category: 'household',
      },
      {
        id: 'kata',
        name: 'Practicing Kata',
        description: 'Train your moves like a warrior!',
        icon: '🥋',
        base_credits: 8,
        category: 'education',
      },
      {
        id: 'guitar',
        name: 'Practicing Guitar',
        description: 'Make music like a bard!',
        icon: '🎸',
        base_credits: 10,
        category: 'extracurricular',
      },
      {
        id: 'dishes',
        name: 'Doing Dishes',
        description: 'Clean the dishes after feasting!',
        icon: '🍽️',
        base_credits: 6,
        category: 'household',
      },
      {
        id: 'laundry',
        name: 'Hanging Clothes',
        description: 'Organize your armor and gear!',
        icon: '👕',
        base_credits: 4,
        category: 'household',
      },
      {
        id: 'ebay',
        name: 'Selling on eBay',
        description: 'Trade like a merchant!',
        icon: '💰',
        base_credits: 15,
        category: 'entrepreneurial',
      },
      {
        id: 'reading',
        name: 'Reading Books',
        description: 'Gain knowledge like an enchanter!',
        icon: '📚',
        base_credits: 7,
        category: 'education',
      },
      {
        id: 'homework',
        name: 'Doing Homework',
        description: 'Complete your scholarly quests!',
        icon: '📝',
        base_credits: 12,
        category: 'education',
      },
      {
        id: 'exercise',
        name: 'Exercise',
        description: 'Build strength like a warrior!',
        icon: '💪',
        base_credits: 8,
        category: 'extracurricular',
      },
    ];

    for (const activity of activities) {
      await this.run(
        `INSERT INTO activities (id, name, description, icon, base_credits, category) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          activity.id,
          activity.name,
          activity.description,
          activity.icon,
          activity.base_credits,
          activity.category,
        ],
      );
    }

    // Insert default spending categories
    const spendingCategories = [
      {
        id: 'meals',
        name: 'Meals & Treats',
        description: 'Special meals, snacks, or restaurant visits',
        icon: '🍔',
      },
      {
        id: 'books',
        name: 'Books & Learning (15pc)',
        description: 'Books and learning materials (typical: 15 credits)',
        icon: '📚',
      },
      {
        id: 'goodgames',
        name: 'Good Games (4pc)',
        description: 'Good Games store purchases (typical: 4 credits)',
        icon: '�',
      },
      {
        id: 'computer',
        name: 'Computer (1500pc)',
        description: 'Computer or hardware purchases (approx 1500 credits)',
        icon: '💻',
      },
      {
        id: 'ebay',
        name: 'Selling on eBay (variable)',
        description: 'Admin chooses credit reward upon sale',
        icon: '💰',
      },
    ];

    for (const category of spendingCategories) {
      await this.run(
        `INSERT INTO spending_categories (id, name, description, icon) 
         VALUES (?, ?, ?, ?)`,
        [category.id, category.name, category.description, category.icon],
      );
    }

    logger.info('Default data inserted successfully');
  }

  async run(sql: string, params: any[] = []): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const self = this;
      (this.db as sqlite3.Database).run(sql, params, async function (err) {
        if (err) {
          logger.error('Database run error:', { sql, params, error: err });
          reject(err);
        } else {
          try {
            // Heuristic: upload on potential write statements
            const lowered = sql.trim().toLowerCase();
            if (
              lowered.startsWith('insert') ||
              lowered.startsWith('update') ||
              lowered.startsWith('delete') ||
              lowered.startsWith('create') ||
              lowered.startsWith('drop') ||
              lowered.startsWith('alter') ||
              lowered.startsWith('replace')
            ) {
              await (self as any).uploadToS3?.();
            }
            resolve();
          } catch (e) {
            reject(e);
          }
        }
      });
    });
  }

  async get(sql: string, params: any[] = []): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      this.db.get(sql, params, (err, row) => {
        if (err) {
          logger.error('Database get error:', { sql, params, error: err });
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  async all(sql: string, params: any[] = []): Promise<any[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      this.db.all(sql, params, (err, rows) => {
        if (err) {
          logger.error('Database all error:', { sql, params, error: err });
          reject(err);
        } else {
          resolve(rows || []);
        }
      });
    });
  }

  async close(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        resolve();
        return;
      }

      this.db.close(async (err) => {
        if (err) {
          logger.error('Database close error:', err);
          reject(err);
        } else {
          try {
            await this.uploadToS3();
          } catch (e) {
            logger.error('Error uploading DB to S3 on close', e);
          }
          logger.info('Database connection closed');
          resolve();
        }
      });
    });
  }
}

export const database = new Database(process.env.DATABASE_URL);
