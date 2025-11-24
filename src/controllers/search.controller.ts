import { Request, Response, NextFunction } from 'express';
import { OrdersService } from '../services/orders.service';

export class SearchController {
  private ordersService = new OrdersService();
  
  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.id;
      const query = req.query.q as string;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;
      
      if (!query) {
        res.status(400).json({
          success: false,
          error: 'Search query is required',
        });
        return;
      }
      
      const result = await this.ordersService.getAll(
        {
          search: query,
          limit,
        },
        userId
      );
      
      res.json({
        success: true,
        data: result.data,
        meta: {
          query,
          total: result.meta.total,
          limit,
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

