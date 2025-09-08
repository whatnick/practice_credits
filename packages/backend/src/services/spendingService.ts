import { database } from '../models/database';
import {
  SpendingTransaction,
  CreateSpendingRequest,
  UpdateSpendingStatusRequest,
  SpendingCategory,
} from '../types';
import { v4 as uuidv4 } from 'uuid';
// Import logger without type errors for now
const logger = console;

export class SpendingService {
  async createSpendingRequest(
    userId: string,
    request: CreateSpendingRequest,
  ): Promise<SpendingTransaction> {
    try {
      // Get spending category details
      const category = await database.get(
        'SELECT * FROM spending_categories WHERE id = ? AND is_active = 1',
        [request.categoryId],
      );

      if (!category) {
        throw new Error('Spending category not found or inactive');
      }

      // Check user balance
      const balance = await database.get(
        'SELECT current_balance FROM user_balances WHERE user_id = ?',
        [userId],
      );

      const requestedCredits =
        typeof request.credits === 'number'
          ? request.credits
          : this.defaultCreditsForCategory(request.categoryId);

      if (!balance || balance.current_balance < requestedCredits) {
        throw new Error('Insufficient credits for this purchase');
      }

      // Create spending request
      const transaction = {
        id: uuidv4(),
        userId,
        categoryId: request.categoryId,
        categoryName: category.name,
        credits: requestedCredits,
        description: request.description,
        notes: request.notes || undefined,
        status: 'pending' as const,
      };

      await database.run(
        `INSERT INTO spending_transactions (id, user_id, category_id, category_name, credits, description, notes, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          transaction.id,
          transaction.userId,
          transaction.categoryId,
          transaction.categoryName,
          transaction.credits,
          transaction.description,
          transaction.notes,
          transaction.status,
        ],
      );

      logger.log(
        `Spending request created: ${transaction.credits} credits for user ${userId} - ${category.name}`,
      );

      return {
        ...transaction,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as SpendingTransaction;
    } catch (error) {
      logger.error('Error creating spending request:', error);
      throw error;
    }
  }

  async updateSpendingStatus(
    transactionId: string,
    adminId: string,
    request: UpdateSpendingStatusRequest,
  ): Promise<SpendingTransaction> {
    try {
      // Get the transaction
      const transaction = await database.get('SELECT * FROM spending_transactions WHERE id = ?', [
        transactionId,
      ]);

      if (!transaction) {
        throw new Error('Spending transaction not found');
      }

      if (transaction.status !== 'pending') {
        throw new Error('Transaction has already been processed');
      }

      // Admin may adjust credits on approval for variable categories
      let newCredits = transaction.credits;
      if (
        request.status === 'approved' &&
        transaction.category_id === 'ebay' &&
        typeof (request as any).credits === 'number'
      ) {
        newCredits = (request as any).credits;
      }

      // Update the transaction
      await database.run(
        `UPDATE spending_transactions 
         SET status = ?, approved_by = ?, approved_at = CURRENT_TIMESTAMP, notes = ?, credits = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [request.status, adminId, request.notes || transaction.notes, newCredits, transactionId],
      );

      logger.log(`Spending request ${request.status} by admin ${adminId}: ${transactionId}`);

      // Get updated transaction
      const updatedTransaction = await database.get(
        'SELECT * FROM spending_transactions WHERE id = ?',
        [transactionId],
      );

      return this.mapDatabaseRowToTransaction(updatedTransaction);
    } catch (error) {
      logger.error('Error updating spending status:', error);
      throw error;
    }
  }

  private defaultCreditsForCategory(categoryId: string): number {
    switch (categoryId) {
      case 'books':
        return 15;
      case 'goodgames':
        return 4;
      case 'computer':
        return 1500;
      default:
        return 1; // minimal default if not specified
    }
  }

  async getUserSpendingTransactions(
    userId: string,
    limit: number = 50,
    offset: number = 0,
  ): Promise<SpendingTransaction[]> {
    try {
      const transactions = await database.all(
        `SELECT * FROM spending_transactions 
         WHERE user_id = ? 
         ORDER BY created_at DESC 
         LIMIT ? OFFSET ?`,
        [userId, limit, offset],
      );

      return transactions.map(this.mapDatabaseRowToTransaction);
    } catch (error) {
      logger.error('Error getting user spending transactions:', error);
      throw error;
    }
  }

  async getPendingSpendingRequests(
    limit: number = 50,
    offset: number = 0,
  ): Promise<SpendingTransaction[]> {
    try {
      const transactions = await database.all(
        `SELECT st.*, u.name as user_name, u.email as user_email
         FROM spending_transactions st
         JOIN users u ON st.user_id = u.id
         WHERE st.status = 'pending'
         ORDER BY st.created_at ASC 
         LIMIT ? OFFSET ?`,
        [limit, offset],
      );

      return transactions.map((row) => ({
        ...this.mapDatabaseRowToTransaction(row),
        userName: row.user_name,
        userEmail: row.user_email,
      }));
    } catch (error) {
      logger.error('Error getting pending spending requests:', error);
      throw error;
    }
  }

  async getAllSpendingCategories(): Promise<SpendingCategory[]> {
    try {
      const categories = await database.all(
        'SELECT * FROM spending_categories WHERE is_active = 1 ORDER BY name',
      );

      return categories.map((category) => ({
        id: category.id,
        name: category.name,
        description: category.description,
        icon: category.icon,
        isActive: category.is_active === 1,
        createdAt: new Date(category.created_at),
        updatedAt: new Date(category.updated_at),
      }));
    } catch (error) {
      logger.error('Error getting spending categories:', error);
      throw error;
    }
  }

  async getSpendingStats(userId?: string, days: number = 30): Promise<any> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      let query = `SELECT 
        COUNT(*) as total_requests,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_requests,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_requests,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_requests,
        SUM(CASE WHEN status = 'approved' THEN credits ELSE 0 END) as total_spent,
        AVG(CASE WHEN status = 'approved' THEN credits ELSE NULL END) as avg_spending
       FROM spending_transactions 
       WHERE created_at >= ?`;

      const params = [startDate.toISOString()];

      if (userId) {
        query += ' AND user_id = ?';
        params.push(userId);
      }

      const stats = await database.get(query, params);

      return {
        totalRequests: stats?.total_requests || 0,
        pendingRequests: stats?.pending_requests || 0,
        approvedRequests: stats?.approved_requests || 0,
        rejectedRequests: stats?.rejected_requests || 0,
        totalSpent: stats?.total_spent || 0,
        avgSpending: Math.round(stats?.avg_spending || 0),
        period: `${days} days`,
      };
    } catch (error) {
      logger.error('Error getting spending stats:', error);
      throw error;
    }
  }

  private mapDatabaseRowToTransaction(row: any): SpendingTransaction {
    return {
      id: row.id,
      userId: row.user_id,
      categoryId: row.category_id,
      categoryName: row.category_name,
      credits: row.credits,
      description: row.description,
      notes: row.notes,
      approvedBy: row.approved_by,
      approvedAt: row.approved_at ? new Date(row.approved_at) : undefined,
      status: row.status,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}

export const spendingService = new SpendingService();
