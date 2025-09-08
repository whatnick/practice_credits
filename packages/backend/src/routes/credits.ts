import { Router, Request, Response } from 'express';
import { authenticateJWT, requireAuth, requireOwnershipOrAdmin } from '../middleware/auth';
import { creditService } from '../services/creditService';
import { ApiResponse, CreateCreditTransactionRequest } from '../types';
import { body, param, query, validationResult } from 'express-validator';
// Import logger without type errors for now
const logger = console;

const router: Router = Router();

// Apply JWT authentication to all routes
router.use(authenticateJWT);
router.use(requireAuth);

// Validation middleware
const validateRequest = (req: Request, res: Response, next: Function): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array(),
      timestamp: new Date(),
    } as ApiResponse);
    return;
  }
  next();
};

// Add credits (earn credits for completing activity)
router.post(
  '/',
  [
    body('activityId').isString().notEmpty().withMessage('Activity ID is required'),
    body('credits').optional().isInt({ min: 1 }).withMessage('Credits must be a positive integer'),
    body('notes').optional().isString().trim(),
  ],
  validateRequest,
  async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const request: CreateCreditTransactionRequest = req.body;

      const transaction = await creditService.addCredits(user.id, request);

      res.status(201).json({
        success: true,
        data: transaction,
        message: `${transaction.credits} credits earned for ${transaction.activityName}!`,
        timestamp: new Date(),
      } as ApiResponse);
    } catch (error: any) {
      logger.error('Add credits error:', error);
      res.status(400).json({
        success: false,
        error: error.message || 'Failed to add credits',
        timestamp: new Date(),
      } as ApiResponse);
    }
  },
);

// Get user's credit transactions
router.get(
  '/transactions/:userId',
  [
    param('userId').isUUID().withMessage('Invalid user ID'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1-100'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Offset must be non-negative'),
  ],
  requireOwnershipOrAdmin('userId'),
  validateRequest,
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;

      const transactions = await creditService.getUserTransactions(userId, limit, offset);

      res.json({
        success: true,
        data: transactions,
        timestamp: new Date(),
      } as ApiResponse);
    } catch (error: any) {
      logger.error('Get user transactions error:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to get transactions',
        timestamp: new Date(),
      } as ApiResponse);
    }
  },
);

// Get user's current balance
router.get(
  '/balance/:userId',
  [param('userId').isUUID().withMessage('Invalid user ID')],
  requireOwnershipOrAdmin('userId'),
  validateRequest,
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const balance = await creditService.getUserBalance(userId);

      res.json({
        success: true,
        data: balance,
        timestamp: new Date(),
      } as ApiResponse);
    } catch (error: any) {
      logger.error('Get user balance error:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to get balance',
        timestamp: new Date(),
      } as ApiResponse);
    }
  },
);

// Get all available activities
router.get('/activities', async (_req: Request, res: Response): Promise<void> => {
  try {
    const activities = await creditService.getAllActivities();

    res.json({
      success: true,
      data: activities,
      timestamp: new Date(),
    } as ApiResponse);
  } catch (error: any) {
    logger.error('Get activities error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get activities',
      timestamp: new Date(),
    } as ApiResponse);
  }
});

// Get user's credit statistics
router.get(
  '/stats/:userId',
  [
    param('userId').isUUID().withMessage('Invalid user ID'),
    query('days').optional().isInt({ min: 1, max: 365 }).withMessage('Days must be between 1-365'),
  ],
  requireOwnershipOrAdmin('userId'),
  validateRequest,
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const days = parseInt(req.query.days as string) || 30;

      const stats = await creditService.getTransactionStats(userId, days);

      res.json({
        success: true,
        data: stats,
        timestamp: new Date(),
      } as ApiResponse);
    } catch (error: any) {
      logger.error('Get credit stats error:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to get statistics',
        timestamp: new Date(),
      } as ApiResponse);
    }
  },
);

export default router;
