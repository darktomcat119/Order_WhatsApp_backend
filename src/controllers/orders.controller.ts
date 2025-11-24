import { Request, Response, NextFunction } from 'express';
import { OrdersService } from '../services/orders.service';
import { validate } from '../middleware/validator';
import { z } from 'zod';
import { getClientIp } from '../utils/helpers';
import { OrderStatus, NotificationMethod } from '@prisma/client';

const orderCreateSchema = z.object({
  customerPhone: z.string().min(9, 'Phone number too short').regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone format'),
  customerName: z.string().optional(),
  supplier: z.string().min(1, 'Supplier is required'),
  productReference: z.string().min(1, 'Product reference is required'),
  quantity: z.number().positive('Quantity must be positive'),
  price: z.number().positive('Price must be positive'),
  observations: z.string().optional(),
});

const orderUpdateSchema = z.object({
  customerPhone: z.string().min(9).regex(/^\+?[1-9]\d{1,14}$/).optional(),
  customerName: z.string().optional(),
  supplier: z.string().min(1).optional(),
  productReference: z.string().min(1).optional(),
  quantity: z.number().positive().optional(),
  price: z.number().positive().optional(),
  observations: z.string().optional(),
});

const statusUpdateSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  notificationMethod: z.nativeEnum(NotificationMethod).optional(),
});

export class OrdersController {
  private service = new OrdersService();
  
  getAll = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const filters = {
        page: req.query.page ? parseInt(req.query.page as string, 10) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : undefined,
        status: req.query.status as OrderStatus | undefined,
        search: req.query.search as string | undefined,
        supplier: req.query.supplier as string | undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        sortBy: req.query.sortBy as string | undefined,
        sortOrder: req.query.sortOrder as 'asc' | 'desc' | undefined,
      };
      
      const result = await this.service.getAll(filters, userId);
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
      const order = await this.service.getById(req.params.id);
      res.json({
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  };
  
  create = [
    validate(orderCreateSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = req.user!.id;
        const ipAddress = getClientIp(req);
        const order = await this.service.create(req.body, userId, ipAddress);
        res.status(201).json({
          success: true,
          data: order,
        });
      } catch (error) {
        next(error);
      }
    },
  ];
  
  update = [
    validate(orderUpdateSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = req.user!.id;
        const ipAddress = getClientIp(req);
        const order = await this.service.update(req.params.id, req.body, userId, ipAddress);
        res.json({
          success: true,
          data: order,
        });
      } catch (error) {
        next(error);
      }
    },
  ];
  
  updateStatus = [
    validate(statusUpdateSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = req.user!.id;
        const order = await this.service.updateStatus(req.params.id, req.body, userId);
        res.json({
          success: true,
          data: order,
        });
      } catch (error) {
        next(error);
      }
    },
  ];
  
  getHistory = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const history = await this.service.getHistory(req.params.id);
      res.json({
        success: true,
        data: history,
      });
    } catch (error) {
      next(error);
    }
  };
  
  getStatusHistory = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const statusHistory = await this.service.getStatusHistory(req.params.id);
      res.json({
        success: true,
        data: statusHistory,
      });
    } catch (error) {
      next(error);
    }
  };
}

