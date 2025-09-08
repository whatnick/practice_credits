import { database } from '../models/database';
import { User } from '../types';
import { v4 as uuidv4 } from 'uuid';
// Import logger without type errors for now
const logger = console;

export class UserService {
  async findOrCreateUserFromGoogle(googleProfile: any): Promise<User> {
    try {
      // Try to find existing user
      let user = await database.get('SELECT * FROM users WHERE google_id = ? OR email = ?', [
        googleProfile.id,
        googleProfile.emails?.[0]?.value,
      ]);

      if (user) {
        // Update user info if needed
        await database.run(
          `UPDATE users SET 
           name = ?, avatar = ?, updated_at = CURRENT_TIMESTAMP 
           WHERE id = ?`,
          [
            googleProfile.displayName || googleProfile.name?.givenName || 'Unknown',
            googleProfile.photos?.[0]?.value,
            user.id,
          ],
        );

        return this.mapDatabaseRowToUser(user);
      }

      // Create new user
      const newUserId = uuidv4();
      const email = googleProfile.emails?.[0]?.value;

      // Determine role based on email (you can customize this logic)
      const role = this.determineUserRole(email);

      await database.run(
        `INSERT INTO users (id, google_id, email, name, avatar, role)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          newUserId,
          googleProfile.id,
          email,
          googleProfile.displayName || googleProfile.name?.givenName || 'Unknown',
          googleProfile.photos?.[0]?.value,
          role,
        ],
      );

      logger.log(`New user created: ${email} with role: ${role}`);

      // Get the created user
      user = await database.get('SELECT * FROM users WHERE id = ?', [newUserId]);

      return this.mapDatabaseRowToUser(user);
    } catch (error) {
      logger.error('Error finding/creating user from Google:', error);
      throw error;
    }
  }

  async getUserById(userId: string): Promise<User | null> {
    try {
      const user = await database.get('SELECT * FROM users WHERE id = ?', [userId]);
      return user ? this.mapDatabaseRowToUser(user) : null;
    } catch (error) {
      logger.error('Error getting user by ID:', error);
      throw error;
    }
  }

  async getUserByEmail(email: string): Promise<User | null> {
    try {
      const user = await database.get('SELECT * FROM users WHERE email = ?', [email]);
      return user ? this.mapDatabaseRowToUser(user) : null;
    } catch (error) {
      logger.error('Error getting user by email:', error);
      throw error;
    }
  }

  async getAllUsers(adminUserId: string): Promise<User[]> {
    try {
      // Verify admin permissions
      const admin = await this.getUserById(adminUserId);
      if (!admin || admin.role !== 'admin') {
        throw new Error('Unauthorized: Admin access required');
      }

      const users = await database.all('SELECT * FROM users ORDER BY created_at DESC');
      return users.map(this.mapDatabaseRowToUser);
    } catch (error) {
      logger.error('Error getting all users:', error);
      throw error;
    }
  }

  async updateUserRole(
    adminUserId: string,
    targetUserId: string,
    newRole: 'admin' | 'user',
  ): Promise<User> {
    try {
      // Verify admin permissions
      const admin = await this.getUserById(adminUserId);
      if (!admin || admin.role !== 'admin') {
        throw new Error('Unauthorized: Admin access required');
      }

      // Don't allow changing own role
      if (adminUserId === targetUserId) {
        throw new Error('Cannot change your own role');
      }

      await database.run('UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
        newRole,
        targetUserId,
      ]);

      const updatedUser = await this.getUserById(targetUserId);
      if (!updatedUser) {
        throw new Error('User not found after update');
      }

      logger.log(`User role updated: ${updatedUser.email} -> ${newRole} by admin ${admin.email}`);

      return updatedUser;
    } catch (error) {
      logger.error('Error updating user role:', error);
      throw error;
    }
  }

  async getUserStats(userId: string): Promise<any> {
    try {
      const user = await this.getUserById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Get user balance
      const balance = await database.get('SELECT * FROM user_balances WHERE user_id = ?', [userId]);

      // Get recent activity count
      const recentActivity = await database.get(
        `SELECT COUNT(*) as count FROM credit_transactions 
         WHERE user_id = ? AND created_at >= date('now', '-7 days')`,
        [userId],
      );

      // Get spending requests count
      const spendingRequests = await database.get(
        `SELECT 
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
          SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved,
          SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected
         FROM spending_transactions WHERE user_id = ?`,
        [userId],
      );

      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          createdAt: user.createdAt,
        },
        balance: balance
          ? {
              totalEarned: balance.total_earned,
              totalSpent: balance.total_spent,
              currentBalance: balance.current_balance,
            }
          : {
              totalEarned: 0,
              totalSpent: 0,
              currentBalance: 0,
            },
        activity: {
          recentTransactions: recentActivity?.count || 0,
          pendingSpending: spendingRequests?.pending || 0,
          approvedSpending: spendingRequests?.approved || 0,
          rejectedSpending: spendingRequests?.rejected || 0,
        },
      };
    } catch (error) {
      logger.error('Error getting user stats:', error);
      throw error;
    }
  }

  private determineUserRole(email: string): 'admin' | 'user' {
    // Customize this logic based on your requirements
    // For now, make specific emails admin
    const adminEmails = [
      'admin@test.com',
      'parent@example.com',
      // Add more admin emails as needed
    ];

    return adminEmails.includes(email.toLowerCase()) ? 'admin' : 'user';
  }

  private mapDatabaseRowToUser(row: any): User {
    return {
      id: row.id,
      googleId: row.google_id,
      email: row.email,
      name: row.name,
      avatar: row.avatar,
      role: row.role,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}

export const userService = new UserService();
