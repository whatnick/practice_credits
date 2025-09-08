import { Router, Request, Response } from 'express';
import { authenticateJWT, requireAuth, requireAdmin } from '../middleware/auth';
import { userService } from '../services/userService';
import { creditService } from '../services/creditService';
import { spendingService } from '../services/spendingService';
import { ApiResponse } from '../types';
import logger from '../utils/logger';

const router: Router = Router();

// Apply authentication middleware
router.use(authenticateJWT);
router.use(requireAuth);
router.use(requireAdmin);

// Get admin dashboard overview
router.get('/overview', async (req: Request, res: Response) => {
  try {
    const user = req.user as any;

    // Get all users
    const users = await userService.getAllUsers(user.id);

    // Get pending spending requests
    const pendingSpending = await spendingService.getPendingSpendingRequests(10, 0);

    // Get overall statistics
    const creditStats = await creditService.getTransactionStats(user.id, 30);
    const spendingStats = await spendingService.getSpendingStats(undefined, 30);

    // Calculate user summary
    const userSummary = {
      totalUsers: users.length,
      adminUsers: users.filter((u) => u.role === 'admin').length,
      regularUsers: users.filter((u) => u.role === 'user').length,
      newUsersThisMonth: users.filter((u) => {
        const monthAgo = new Date();
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        return u.createdAt > monthAgo;
      }).length,
    };

    res.json({
      success: true,
      data: {
        users: userSummary,
        credits: creditStats,
        spending: spendingStats,
        pendingApprovals: {
          count: pendingSpending.length,
          requests: pendingSpending,
        },
      },
      timestamp: new Date(),
    } as ApiResponse);
  } catch (error: any) {
    logger.error('Admin overview error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get admin overview',
      timestamp: new Date(),
    } as ApiResponse);
  }
});

// Get all users (admin view)
router.get('/users', async (req: Request, res: Response) => {
  try {
    const user = req.user as any;
    const users = await userService.getAllUsers(user.id);

    // Get balance for each user
    const usersWithBalances = await Promise.all(
      users.map(async (u) => {
        try {
          const balance = await creditService.getUserBalance(u.id);
          const stats = await userService.getUserStats(u.id);
          return {
            ...u,
            balance,
            activityStats: stats.activity,
          };
        } catch (error) {
          logger.error(`Error getting balance for user ${u.id}:`, error);
          return {
            ...u,
            balance: { totalEarned: 0, totalSpent: 0, currentBalance: 0 },
            activityStats: { recentTransactions: 0, pendingSpending: 0 },
          };
        }
      }),
    );

    res.json({
      success: true,
      data: usersWithBalances,
      timestamp: new Date(),
    } as ApiResponse);
  } catch (error: any) {
    logger.error('Get admin users error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get users',
      timestamp: new Date(),
    } as ApiResponse);
  }
});

// Update user role
router.patch('/users/:userId/role', async (req: Request, res: Response): Promise<void> => {
  try {
    const admin = req.user as any;
    const { userId } = req.params;
    const { role } = req.body;

    if (!role || !['admin', 'user'].includes(role)) {
      res.status(400).json({
        success: false,
        error: 'Invalid role: must be "admin" or "user"',
        timestamp: new Date(),
      } as ApiResponse);
      return;
    }

    const updatedUser = await userService.updateUserRole(admin.id, userId, role);

    res.json({
      success: true,
      data: updatedUser,
      message: `User role updated to ${role}`,
      timestamp: new Date(),
    } as ApiResponse);
  } catch (error: any) {
    logger.error('Update user role error:', error);
    res.status(400).json({
      success: false,
      error: error.message || 'Failed to update user role',
      timestamp: new Date(),
    } as ApiResponse);
    return;
  }
});

// Get system statistics
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const days = parseInt(req.query.days as string) || 30;

    // Get overall credit stats (all users)
    const creditStats = await creditService.getTransactionStats('all', days);

    // Get overall spending stats (all users)
    const spendingStats = await spendingService.getSpendingStats(undefined, days);

    // Get user growth stats
    const user = req.user as any;
    const allUsers = await userService.getAllUsers(user.id);

    const userGrowth = {
      total: allUsers.length,
      newThisPeriod: allUsers.filter((u) => {
        const periodStart = new Date();
        periodStart.setDate(periodStart.getDate() - days);
        return u.createdAt > periodStart;
      }).length,
    };

    res.json({
      success: true,
      data: {
        period: `${days} days`,
        users: userGrowth,
        credits: creditStats,
        spending: spendingStats,
      },
      timestamp: new Date(),
    } as ApiResponse);
  } catch (error: any) {
    logger.error('Get admin stats error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get system statistics',
      timestamp: new Date(),
    } as ApiResponse);
  }
});

export default router;
