import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { validate } from '../middleware/validator';
import { z } from 'zod';
// getClientIp imported for future use

const loginSchema = z.object({
  email: z.string().email('A valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  // Role is not allowed in registration - all users are created as USER
  // SUPER_ADMIN can only be created via database seeder
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export class AuthController {
  private service = new AuthService();
  
  register = [
    validate(registerSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user = await this.service.register(req.body);
        res.status(201).json({
          success: true,
          data: user,
        });
      } catch (error) {
        next(error);
      }
    },
  ];
  
  login = [
    validate(loginSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await this.service.login(req.body);
        res.json({
          success: true,
          data: result,
        });
      } catch (error) {
        next(error);
      }
    },
  ];
  
  refresh = [
    validate(refreshSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await this.service.refreshToken(req.body.refreshToken);
        res.json({
          success: true,
          data: result,
        });
      } catch (error) {
        next(error);
      }
    },
  ];
  
  logout = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      // In a more complete implementation, you would invalidate the refresh token
      res.json({
        success: true,
        message: 'Logged out successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}

