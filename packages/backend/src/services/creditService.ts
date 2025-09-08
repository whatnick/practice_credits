import { database } from '../models/database';
import { CreditTransaction, CreateCreditTransactionRequest, UserBalance } from '../types';
import { v4 as uuidv4 } from 'uuid';
// Import logger without type errors for now
const logger = console;

export class CreditService {
  async addCredits(
    userId: string,
    request: CreateCreditTransactionRequest,
  ): Promise<CreditTransaction> {
    try {
      // Get activity details
      const activity = await database.get(
        'SELECT * FROM activities WHERE id = ? AND is_active = 1',
        [request.activityId],
      );

      if (!activity) {
        throw new Error('Activity not found or inactive');
      }

      // Create transaction
      const transaction: Partial<CreditTransaction> = {
        id: uuidv4(),
        userId,
        activityId: request.activityId,
        activityName: activity.name,
        credits: request.credits || activity.base_credits,
        type: 'earn',
        description: `Completed activity: ${activity.name}`,
        notes: request.notes,
      };

      await database.run(
        `INSERT INTO credit_transactions (id, user_id, activity_id, activity_name, credits, type, description, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          transaction.id,
          transaction.userId,
          transaction.activityId,
          transaction.activityName,
          transaction.credits,
          transaction.type,
          transaction.description,
          transaction.notes,
        ],
      );

      logger.log(`Credits added: ${transaction.credits} for user ${userId} - ${activity.name}`);

      return transaction as CreditTransaction;
    } catch (error) {
      logger.error('Error adding credits:', error);
      throw error;
    }
  }

  async getUserTransactions(
    userId: string,
    limit: number = 50,
    offset: number = 0,
  ): Promise<CreditTransaction[]> {
    try {
      const transactions = await database.all(
        `SELECT * FROM credit_transactions 
         WHERE user_id = ? 
         ORDER BY created_at DESC 
         LIMIT ? OFFSET ?`,
        [userId, limit, offset],
      );

      return transactions.map(this.mapDatabaseRowToTransaction);
    } catch (error) {
      logger.error('Error getting user transactions:', error);
      throw error;
    }
  }

  async getUserBalance(userId: string): Promise<UserBalance> {
    try {
      let balance = await database.get('SELECT * FROM user_balances WHERE user_id = ?', [userId]);

      if (!balance) {
        // Calculate and create balance if it doesn't exist
        const earned = await database.get(
          'SELECT COALESCE(SUM(credits), 0) as total FROM credit_transactions WHERE user_id = ? AND type = "earn"',
          [userId],
        );

        const spent = await database.get(
          `SELECT COALESCE(SUM(credits), 0) as total FROM (
            SELECT credits FROM credit_transactions WHERE user_id = ? AND type = "spend"
            UNION ALL
            SELECT credits FROM spending_transactions WHERE user_id = ? AND status = "approved"
          )`,
          [userId, userId],
        );

        const totalEarned = earned?.total || 0;
        const totalSpent = spent?.total || 0;
        const currentBalance = totalEarned - totalSpent;

        await database.run(
          `INSERT INTO user_balances (user_id, total_earned, total_spent, current_balance)
           VALUES (?, ?, ?, ?)`,
          [userId, totalEarned, totalSpent, currentBalance],
        );

        balance = {
          user_id: userId,
          total_earned: totalEarned,
          total_spent: totalSpent,
          current_balance: currentBalance,
          last_updated: new Date().toISOString(),
        };
      }

      return {
        userId: balance.user_id,
        totalEarned: balance.total_earned,
        totalSpent: balance.total_spent,
        currentBalance: balance.current_balance,
        lastUpdated: new Date(balance.last_updated),
      };
    } catch (error) {
      logger.error('Error getting user balance:', error);
      throw error;
    }
  }

  async getAllActivities(): Promise<any[]> {
    try {
      const activities = await database.all(
        'SELECT * FROM activities WHERE is_active = 1 ORDER BY category, name',
      );

      return activities.map((activity) => ({
        id: activity.id,
        name: activity.name,
        description: activity.description,
        icon: activity.icon,
        baseCredits: activity.base_credits,
        category: activity.category,
        isActive: activity.is_active === 1,
        createdAt: new Date(activity.created_at),
        updatedAt: new Date(activity.updated_at),
      }));
    } catch (error) {
      logger.error('Error getting activities:', error);
      throw error;
    }
  }

  async getTransactionStats(userId: string, days: number = 30): Promise<any> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const stats = await database.get(
        `SELECT 
          COUNT(*) as total_transactions,
          SUM(CASE WHEN type = 'earn' THEN credits ELSE 0 END) as total_earned,
          SUM(CASE WHEN type = 'spend' THEN credits ELSE 0 END) as total_spent,
          AVG(CASE WHEN type = 'earn' THEN credits ELSE NULL END) as avg_earned_per_activity
         FROM credit_transactions 
         WHERE user_id = ? AND created_at >= ?`,
        [userId, startDate.toISOString()],
      );

      return {
        totalTransactions: stats?.total_transactions || 0,
        totalEarned: stats?.total_earned || 0,
        totalSpent: stats?.total_spent || 0,
        avgEarnedPerActivity: Math.round(stats?.avg_earned_per_activity || 0),
        period: `${days} days`,
      };
    } catch (error) {
      logger.error('Error getting transaction stats:', error);
      throw error;
    }
  }

  private mapDatabaseRowToTransaction(row: any): CreditTransaction {
    return {
      id: row.id,
      userId: row.user_id,
      activityId: row.activity_id,
      activityName: row.activity_name,
      credits: row.credits,
      type: row.type,
      description: row.description,
      notes: row.notes,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}

export const creditService = new CreditService();
