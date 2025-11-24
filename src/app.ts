import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
// Logger imported but not used directly in this file (used in errorHandler middleware)

// Routes
import authRoutes from './routes/auth.routes';
import ordersRoutes from './routes/orders.routes';
import whatsappRoutes from './routes/whatsapp.routes';
import searchRoutes from './routes/search.routes';
import auditRoutes from './routes/audit.routes';
import usersRoutes from './routes/users.routes';

export function createApp(): Express {
  const app = express();
  
  // Security middleware
  app.use(helmet());
  app.use(cors({
    origin: env.corsOrigin,
    credentials: true,
  }));
  
  // Rate limiting
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
  });
  
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5, // limit auth endpoints to 5 requests per windowMs
    message: 'Too many authentication attempts, please try again later.',
  });
  
  // Body parsing
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  
  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });
  
  // API routes
  app.use('/api/v1/auth', authLimiter, authRoutes);
  app.use('/api/v1/orders', limiter, ordersRoutes);
  app.use('/api/v1/whatsapp', limiter, whatsappRoutes);
  app.use('/api/v1/search', limiter, searchRoutes);
  app.use('/api/v1/audit', limiter, auditRoutes);
  app.use('/api/v1/users', limiter, usersRoutes);
  
  // Error handler (must be last)
  app.use(errorHandler);
  
  return app;
}

