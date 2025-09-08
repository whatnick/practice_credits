import { Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import { userService } from '../services/userService';
// Import logger without type errors for now
const logger = console;

// Extend Express Request interface to include user
declare global {
  namespace Express {
    interface User {
      id: string;
      googleId: string;
      email: string;
      name: string;
      avatar?: string;
      role: 'admin' | 'user';
      createdAt: Date;
      updatedAt: Date;
    }
  }
}

// Configure Google OAuth Strategy
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      callbackURL: process.env.GOOGLE_CALLBACK_URL!,
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const user = await userService.findOrCreateUserFromGoogle(profile);
        return done(null, user);
      } catch (error) {
        logger.error('Google OAuth error:', error);
        return done(error, false);
      }
    },
  ),
);

// Configure JWT Strategy
passport.use(
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: process.env.JWT_SECRET!,
    },
    async (payload, done) => {
      try {
        const user = await userService.getUserById(payload.userId);
        if (user) {
          return done(null, user);
        }
        return done(null, false);
      } catch (error) {
        logger.error('JWT Strategy error:', error);
        return done(error, false);
      }
    },
  ),
);

// Serialize/deserialize user for sessions
passport.serializeUser((user: Express.User, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await userService.getUserById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Middleware to authenticate JWT tokens
export const authenticateJWT = passport.authenticate('jwt', { session: false });

// Middleware to require authentication
export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  if (req.user) {
    next();
  } else {
    res.status(401).json({
      success: false,
      error: 'Authentication required',
      timestamp: new Date(),
    });
  }
};

// Middleware to require admin role
export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({
      success: false,
      error: 'Admin access required',
      timestamp: new Date(),
    });
  }
};

// Middleware to check if user can access resource (own data or admin)
export const requireOwnershipOrAdmin = (userIdParam: string = 'userId') => {
  return (req: Request, res: Response, next: NextFunction) => {
    const requestedUserId = req.params[userIdParam];
    const currentUser = req.user;

    if (!currentUser) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
        timestamp: new Date(),
      });
    }

    // Admin can access any user's data
    if (currentUser.role === 'admin') {
      return next();
    }

    // User can only access their own data
    if (currentUser.id === requestedUserId) {
      return next();
    }

    res.status(403).json({
      success: false,
      error: 'Access denied: You can only access your own data',
      timestamp: new Date(),
    });
  };
};

// Rate limiting middleware
export const createRateLimiter = (windowMs: number, max: number) => {
  const requests = new Map<string, { count: number; resetTime: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();

    if (!requests.has(clientIp)) {
      requests.set(clientIp, { count: 1, resetTime: now + windowMs });
      return next();
    }

    const clientData = requests.get(clientIp)!;

    if (now > clientData.resetTime) {
      requests.set(clientIp, { count: 1, resetTime: now + windowMs });
      return next();
    }

    if (clientData.count >= max) {
      return res.status(429).json({
        success: false,
        error: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil((clientData.resetTime - now) / 1000),
        timestamp: new Date(),
      });
    }

    clientData.count++;
    next();
  };
};

export default passport;
