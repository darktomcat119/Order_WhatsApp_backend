import { Request, Response, NextFunction } from 'express';
import { WhatsAppService } from '../services/whatsapp.service';
import { validate } from '../middleware/validator';
import { z } from 'zod';

const sendMessageSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
  phoneNumber: z.string().min(9, 'Phone number too short').regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone format'),
  message: z.string().min(1, 'Message is required'),
});

export class WhatsAppController {
  private service = new WhatsAppService();
  
  send = [
    validate(sendMessageSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = req.user!.id;
        const result = await this.service.sendMessage(req.body, userId);
        res.json({
          success: true,
          data: {
            messageId: result.id,
            status: result.status,
            sentAt: result.sentAt,
          },
        });
      } catch (error) {
        next(error);
      }
    },
  ];
  
  getMessages = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const messages = await this.service.getMessages(req.params.orderId);
      res.json({
        success: true,
        data: messages,
      });
    } catch (error) {
      next(error);
    }
  };
}

