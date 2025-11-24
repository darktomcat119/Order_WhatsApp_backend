import { Request, Response, NextFunction } from 'express';
import { UsersService } from '../services/users.service';
import { validate } from '../middleware/validator';
import { z } from 'zod';
import { JWTPayload } from '../middleware/auth';

const createUserSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['USER', 'SUPER_ADMIN']).optional(),
});

const updateUserSchema = z.object({
  email: z.string().email('Invalid email address').optional(),
  role: z.enum(['USER', 'SUPER_ADMIN']).optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').optional(),
});

export class UsersController {
  private service = new UsersService();

  getAll = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user as JWTPayload;
      const query = {
        page: req.query.page ? parseInt(req.query.page as string) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
        role: req.query.role as any,
      };
      const result = await this.service.getAll(query, user.id);
      res.json({
        success: true,
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user as JWTPayload;
      const result = await this.service.getById(req.params.id, user.id);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  create = [
    validate(createUserSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user = req.user as JWTPayload;
        const result = await this.service.create(req.body, user.id);
        res.status(201).json({
          success: true,
          data: result,
        });
      } catch (error) {
        next(error);
      }
    },
  ];

  update = [
    validate(updateUserSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user = req.user as JWTPayload;
        const result = await this.service.update(req.params.id, req.body, user.id);
        res.json({
          success: true,
          data: result,
        });
      } catch (error) {
        next(error);
      }
    },
  ];

  delete = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user as JWTPayload;
      await this.service.delete(req.params.id, user.id);
      res.json({
        success: true,
        message: 'User deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}

