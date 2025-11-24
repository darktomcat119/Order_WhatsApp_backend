import { Request, Response, NextFunction } from 'express';
import { AuditService } from '../services/audit.service';

export class AuditController {
  private service = new AuditService();
  
  getLogs = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = {
        page: req.query.page ? parseInt(req.query.page as string, 10) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : undefined,
        userId: req.query.userId as string | undefined,
        orderId: req.query.orderId as string | undefined,
        actionType: req.query.actionType as string | undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
      };
      
      const result = await this.service.getLogs(filters);
      res.json({
        success: true,
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      next(error);
    }
  };
  
  exportLogs = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = {
        page: req.query.page ? parseInt(req.query.page as string, 10) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : undefined,
        userId: req.query.userId as string | undefined,
        orderId: req.query.orderId as string | undefined,
        actionType: req.query.actionType as string | undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
      };
      
      const result = await this.service.getLogs(filters);
      
      // Convert to CSV
      const csv = [
        ['ID', 'Order ID', 'User', 'Action', 'Field', 'Old Value', 'New Value', 'Timestamp'].join(','),
        ...result.data.map((log) =>
          [
            log.id,
            log.orderId,
            log.user.username,
            log.actionType,
            log.fieldName || '',
            log.oldValue || '',
            log.newValue || '',
            log.timestamp,
          ].join(',')
        ),
      ].join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=audit-logs.csv');
      res.send(csv);
    } catch (error) {
      next(error);
    }
  };
}

