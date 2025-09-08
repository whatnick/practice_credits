import { Router, Request, Response } from 'express';
import {
  authenticateJWT,
  requireAuth,
  requireOwnershipOrAdmin,
  requireAdmin,
} from '../middleware/auth';
import { spendingService } from '../services/spendingService';
import { ApiResponse, CreateSpendingRequest, UpdateSpendingStatusRequest } from '../types';
// Import logger without type errors for now
const logger = console;

const router: Router = Router();

// Apply JWT authentication to all routes
router.use(authenticateJWT);
router.use(requireAuth);

// Create spending request
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const user = req.user as any;
    const request: CreateSpendingRequest = req.body;

    // Basic validation
    if (
      !request.categoryId ||
      !request.description ||
      typeof request.credits !== 'number' ||
      request.credits <= 0
    ) {
      res.status(400).json({
        success: false,
        error: 'Invalid request: categoryId, description, and positive credits are required',
        timestamp: new Date(),
      } as ApiResponse);
      return;
    }

    const transaction = await spendingService.createSpendingRequest(user.id, request);

    res.status(201).json({
      success: true,
      data: transaction,
      message: `Spending request created for ${request.credits} credits`,
      timestamp: new Date(),
    } as ApiResponse);
  } catch (error: any) {
    logger.error('Create spending request error:', error);
    res.status(400).json({
      success: false,
      error: error.message || 'Failed to create spending request',
      timestamp: new Date(),
    } as ApiResponse);
  }
});

// Get user's spending transactions
router.get(
  '/user/:userId',
  requireOwnershipOrAdmin('userId'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;

      const transactions = await spendingService.getUserSpendingTransactions(userId, limit, offset);

      res.json({
        success: true,
        data: transactions,
        timestamp: new Date(),
      } as ApiResponse);
    } catch (error: any) {
      logger.error('Get user spending transactions error:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to get spending transactions',
        timestamp: new Date(),
      } as ApiResponse);
    }
  },
);

// Get pending spending requests (admin only)
router.get('/pending', requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    const transactions = await spendingService.getPendingSpendingRequests(limit, offset);

    res.json({
      success: true,
      data: transactions,
      timestamp: new Date(),
    } as ApiResponse);
  } catch (error: any) {
    logger.error('Get pending spending requests error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get pending requests',
      timestamp: new Date(),
    } as ApiResponse);
  }
});

// Update spending request status (admin only)
router.patch(
  '/:transactionId/status',
  requireAdmin,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { transactionId } = req.params;
      const user = req.user as any;
      const request: UpdateSpendingStatusRequest = req.body;

      // Basic validation
      if (!request.status || !['approved', 'rejected'].includes(request.status)) {
        res.status(400).json({
          success: false,
          error: 'Invalid status: must be "approved" or "rejected"',
          timestamp: new Date(),
        } as ApiResponse);
        return;
      }

      const transaction = await spendingService.updateSpendingStatus(
        transactionId,
        user.id,
        request,
      );

      res.json({
        success: true,
        data: transaction,
        message: `Spending request ${request.status}`,
        timestamp: new Date(),
      } as ApiResponse);
    } catch (error: any) {
      logger.error('Update spending status error:', error);
      res.status(400).json({
        success: false,
        error: error.message || 'Failed to update spending status',
        timestamp: new Date(),
      } as ApiResponse);
    }
  },
);

// Get spending categories
router.get('/categories', async (_req: Request, res: Response): Promise<void> => {
  try {
    const categories = await spendingService.getAllSpendingCategories();

    res.json({
      success: true,
      data: categories,
      timestamp: new Date(),
    } as ApiResponse);
  } catch (error: any) {
    logger.error('Get spending categories error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get spending categories',
      timestamp: new Date(),
    } as ApiResponse);
  }
});

// Get spending statistics
router.get('/stats/:userId?', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const days = parseInt(req.query.days as string) || 30;
    const user = req.user as any;

    // If userId is provided, check permissions
    if (userId && userId !== user.id && user.role !== 'admin') {
      res.status(403).json({
        success: false,
        error: 'Access denied',
        timestamp: new Date(),
      } as ApiResponse);
      return;
    }

    const stats = await spendingService.getSpendingStats(
      userId || (user.role === 'admin' ? undefined : user.id),
      days,
    );

    res.json({
      success: true,
      data: stats,
      timestamp: new Date(),
    } as ApiResponse);
  } catch (error: any) {
    logger.error('Get spending stats error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get spending statistics',
      timestamp: new Date(),
    } as ApiResponse);
  }
});

export default router;
