import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import session from 'express-session';
import dotenv from 'dotenv';

// Import routes
import authRoutes from './routes/auth';
import creditRoutes from './routes/credits';
import spendingRoutes from './routes/spending';

// Import middleware and services
import passport from './middleware/auth';
import { database } from './models/database';
import { ApiResponse } from './types';

// Configure environment
dotenv.config();

const app: express.Application = express();
const PORT = process.env.PORT || 3001;

// Import logger without type errors for now
const logger = console;

// Trust proxy for accurate IP addresses
app.set('trust proxy', 1);

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
      },
    },
  }),
);

// CORS configuration
const corsOptions = {
  origin: function (origin: any, callback: any) {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'];

    // Allow requests with no origin (like mobile apps or Postman)
    if (!origin) return callback(null, true);

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization'],
};

app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// Session configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'your-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  }),
);

// Passport configuration
app.use(passport.initialize());
app.use(passport.session());

// Rate limiting (basic implementation)
const rateLimit = new Map();
app.use((req, res, next) => {
  const clientIP = req.ip || req.connection.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const maxRequests = 100;

  if (!rateLimit.has(clientIP)) {
    rateLimit.set(clientIP, { count: 1, resetTime: now + windowMs });
    return next();
  }

  const clientData = rateLimit.get(clientIP);

  if (now > clientData.resetTime) {
    rateLimit.set(clientIP, { count: 1, resetTime: now + windowMs });
    return next();
  }

  if (clientData.count >= maxRequests) {
    return res.status(429).json({
      success: false,
      error: 'Too many requests',
      retryAfter: Math.ceil((clientData.resetTime - now) / 1000),
      timestamp: new Date(),
    } as ApiResponse);
  }

  clientData.count++;
  next();
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/credits', creditRoutes);
app.use('/api/spending', spendingRoutes);

// Import admin routes
import adminRoutes from './routes/admin';
app.use('/api/admin', adminRoutes);

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'Practice Credits API is running',
    timestamp: new Date(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
  } as ApiResponse);
});

// API documentation endpoint
app.get('/api', (_req, res) => {
  res.json({
    success: true,
    message: 'Practice Credits API v1.0.0',
    endpoints: {
      auth: {
        'GET /api/auth/google': 'Initiate Google OAuth',
        'GET /api/auth/google/callback': 'Google OAuth callback',
        'GET /api/auth/me': 'Get current user info',
        'POST /api/auth/logout': 'Logout user',
        'POST /api/auth/demo-login': 'Demo login (dev only)',
      },
      credits: {
        'POST /api/credits': 'Add credits for completed activity',
        'GET /api/credits/transactions/:userId': 'Get user credit transactions',
        'GET /api/credits/balance/:userId': 'Get user credit balance',
        'GET /api/credits/activities': 'Get all activities',
        'GET /api/credits/stats/:userId': 'Get user credit statistics',
      },
      spending: {
        'POST /api/spending': 'Create spending request',
        'GET /api/spending/user/:userId': 'Get user spending transactions',
        'GET /api/spending/pending': 'Get pending spending requests (admin)',
        'PATCH /api/spending/:transactionId/status': 'Update spending status (admin)',
        'GET /api/spending/categories': 'Get spending categories',
        'GET /api/spending/stats/:userId?': 'Get spending statistics',
      },
    },
    timestamp: new Date(),
  } as ApiResponse);
});

// 404 handler
app.use('*', (_req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    timestamp: new Date(),
  } as ApiResponse);
});

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('Unhandled error:', err);

  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error',
    timestamp: new Date(),
  } as ApiResponse);
});

// Initialize database and start server
const startServer = async () => {
  try {
    await database.initialize();
    logger.log('Database initialized successfully');

    const server = app.listen(PORT, () => {
      logger.log(`🚀 Practice Credits API server running on port ${PORT}`);
      logger.log(`📚 API Documentation: http://localhost:${PORT}/api`);
      logger.log(`🏥 Health Check: http://localhost:${PORT}/health`);
      logger.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      logger.log('SIGTERM received, shutting down gracefully');
      server.close(async () => {
        await database.close();
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      logger.log('SIGINT received, shutting down gracefully');
      server.close(async () => {
        await database.close();
        process.exit(0);
      });
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
if (require.main === module) {
  startServer();
}

export default app;
