import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Database } from './models/database';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Basic middleware
app.use(
  cors({
    origin: 'http://localhost:3000',
    credentials: true,
  }),
);
app.use(express.json());

// Initialize database
let db: Database;

async function initializeServer() {
  try {
    db = new Database();
    await db.initialize();
    console.log('✅ Database initialized successfully');

    // Basic routes
    app.get('/health', (_req, res) => {
      res.json({
        status: 'ok',
        message: 'Practice Credits Backend API is running!',
        timestamp: new Date(),
        database: 'connected',
      });
    });

    app.get('/api', (_req, res) => {
      res.json({
        name: 'Practice Credits API',
        version: '1.0.0',
        endpoints: {
          health: '/health',
          activities: '/api/activities',
          credits: '/api/credits',
          spending: '/api/spending',
          auth: '/api/auth',
        },
        timestamp: new Date(),
      });
    });

    // Get activities
    app.get('/api/activities', async (_req, res) => {
      try {
        const activities = await db.all('SELECT * FROM activities WHERE is_active = 1');
        res.json({
          success: true,
          data: activities,
          count: activities.length,
          timestamp: new Date(),
        });
      } catch (error: any) {
        res.status(500).json({
          success: false,
          error: error.message,
          timestamp: new Date(),
        });
      }
    });

    // Get spending categories
    app.get('/api/spending/categories', async (_req, res) => {
      try {
        const categories = await db.all('SELECT * FROM spending_categories WHERE is_active = 1');
        res.json({
          success: true,
          data: categories,
          count: categories.length,
          timestamp: new Date(),
        });
      } catch (error: any) {
        res.status(500).json({
          success: false,
          error: error.message,
          timestamp: new Date(),
        });
      }
    });

    // Basic demo credit earning endpoint
    app.post('/api/credits/demo', async (req, res): Promise<void> => {
      try {
        const { activityId, amount = 5 } = req.body;
        const userId = 'demo-user';

        // Get activity info
        const activity = await db.get('SELECT * FROM activities WHERE id = ? AND is_active = 1', [
          activityId || 'vacuum',
        ]);

        if (!activity) {
          res.status(404).json({
            success: false,
            error: 'Activity not found',
            timestamp: new Date(),
          });
          return;
        }

        // Insert credit transaction
        const transactionId = Date.now().toString();
        await db.run(
          `
          INSERT INTO credit_transactions (id, user_id, activity_id, credits, type, description, created_at, updated_at)
          VALUES (?, ?, ?, ?, 'earn', ?, datetime('now'), datetime('now'))
        `,
          [transactionId, userId, activity.id, amount, `Earned credits for ${activity.name}`],
        );

        res.json({
          success: true,
          message: `Successfully earned ${amount} credits for ${activity.name}!`,
          data: {
            transactionId,
            activityName: activity.name,
            creditsEarned: amount,
            description: `Earned credits for ${activity.name}`,
          },
          timestamp: new Date(),
        });
      } catch (error: any) {
        res.status(500).json({
          success: false,
          error: error.message,
          timestamp: new Date(),
        });
      }
    });

    // Get user balance (demo)
    app.get('/api/credits/balance', async (_req, res): Promise<void> => {
      try {
        const userId = 'demo-user';

        const earned = await db.get(
          `
          SELECT COALESCE(SUM(credits), 0) as total 
          FROM credit_transactions 
          WHERE user_id = ? AND type = 'earn'
        `,
          [userId],
        );

        const spent = await db.get(
          `
          SELECT COALESCE(SUM(credits), 0) as total 
          FROM credit_transactions 
          WHERE user_id = ? AND type = 'spend'
        `,
          [userId],
        );

        const balance = {
          totalEarned: earned?.total || 0,
          totalSpent: spent?.total || 0,
          currentBalance: (earned?.total || 0) - (spent?.total || 0),
        };

        res.json({
          success: true,
          data: balance,
          timestamp: new Date(),
        });
      } catch (error: any) {
        res.status(500).json({
          success: false,
          error: error.message,
          timestamp: new Date(),
        });
      }
    });

    app.listen(PORT, () => {
      console.log(`🚀 Practice Credits Backend API running on http://localhost:${PORT}`);
      console.log(`📊 Database: SQLite database connected`);
      console.log(`🌐 API Documentation: http://localhost:${PORT}/api`);
      console.log(`❤️  Health Check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('❌ Failed to initialize server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n📴 Shutting down server...');
  if (db) {
    await db.close();
    console.log('✅ Database connection closed');
  }
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n📴 Shutting down server...');
  if (db) {
    await db.close();
    console.log('✅ Database connection closed');
  }
  process.exit(0);
});

initializeServer();
