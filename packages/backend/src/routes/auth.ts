import { Router, Request, Response } from 'express';
import passport from '../middleware/auth';
import { generateToken } from '../utils/auth';
import { userService } from '../services/userService';
import { ApiResponse } from '../types';
// Import logger without type errors for now
const logger = console;

const router = Router();

// Google OAuth routes
router.get('/google', 
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get('/google/callback',
  passport.authenticate('google', { failureRedirect: '/login' }),
  async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      if (!user) {
        return res.redirect(`${process.env.FRONTEND_URL}/login?error=auth_failed`);
      }

      // Generate JWT token
      const token = generateToken(user);
      
      // Redirect to frontend with token
      res.redirect(`${process.env.FRONTEND_URL}/auth-success?token=${token}`);
    } catch (error) {
      logger.error('OAuth callback error:', error);
      res.redirect(`${process.env.FRONTEND_URL}/login?error=server_error`);
    }
  }
);

// Get current user info
router.get('/me', 
  passport.authenticate('jwt', { session: false }),
  async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'User not found',
          timestamp: new Date()
        } as ApiResponse);
      }

      const userStats = await userService.getUserStats(user.id);

      res.json({
        success: true,
        data: userStats,
        timestamp: new Date()
      } as ApiResponse);
    } catch (error) {
      logger.error('Get current user error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date()
      } as ApiResponse);
    }
  }
);

// Logout (invalidate token on client side)
router.post('/logout', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Logged out successfully. Please clear token on client.',
    timestamp: new Date()
  } as ApiResponse);
});

// Demo login for development (remove in production)
if (process.env.NODE_ENV === 'development') {
  router.post('/demo-login', async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({
          success: false,
          error: 'Email is required',
          timestamp: new Date()
        } as ApiResponse);
      }

      let user = await userService.getUserByEmail(email);
      
      if (!user) {
        // Create demo user
        const demoProfile = {
          id: `demo-${Date.now()}`,
          displayName: email.includes('admin') ? 'Demo Admin' : 'Demo User',
          emails: [{ value: email }],
          photos: [{ value: 'https://via.placeholder.com/150' }]
        };
        
        user = await userService.findOrCreateUserFromGoogle(demoProfile);
      }

      const token = generateToken(user);

      res.json({
        success: true,
        data: { 
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            avatar: user.avatar
          },
          token 
        },
        timestamp: new Date()
      } as ApiResponse);
    } catch (error) {
      logger.error('Demo login error:', error);
      res.status(500).json({
        success: false,
        error: 'Login failed',
        timestamp: new Date()
      } as ApiResponse);
    }
  });
}

export default router;
