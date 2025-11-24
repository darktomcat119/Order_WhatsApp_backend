import prisma from '../config/database';
import { env } from '../config/env';
import { OrdersService } from './orders.service';

interface SendMessageInput {
  orderId: string;
  phoneNumber: string;
  message: string;
}

export class WhatsAppService {
  private ordersService = new OrdersService();
  
  async sendMessage(data: SendMessageInput, userId: string) {
    // Verify order exists
    await this.ordersService.getById(data.orderId);
    
    // Create message record
    const whatsappMessage = await prisma.whatsAppMessage.create({
      data: {
        orderId: data.orderId,
        phoneNumber: data.phoneNumber,
        message: data.message,
        status: 'PENDING',
      },
    });
    
    try {
      // TODO: Integrate with actual WhatsApp API
      // For now, simulate API call
      const success = await this.callWhatsAppAPI(data.phoneNumber, data.message);
      
      if (success) {
        // Update message status
        await prisma.whatsAppMessage.update({
          where: { id: whatsappMessage.id },
          data: {
            status: 'SENT',
            sentAt: new Date(),
          },
        });
        
        // Update order status to CUSTOMER_NOTIFIED
        await this.ordersService.updateStatus(
          data.orderId,
          {
            status: 'CUSTOMER_NOTIFIED',
            notificationMethod: 'WHATSAPP',
          },
          userId
        );
        
        // Update message as delivered (simulated)
        setTimeout(async () => {
          await prisma.whatsAppMessage.update({
            where: { id: whatsappMessage.id },
            data: {
              status: 'DELIVERED',
              deliveredAt: new Date(),
            },
          });
        }, 2000);
      } else {
        throw new Error('Failed to send WhatsApp message');
      }
      
      return whatsappMessage;
    } catch (error) {
      // Update message status to failed
      await prisma.whatsAppMessage.update({
        where: { id: whatsappMessage.id },
        data: {
          status: 'FAILED',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        },
      });
      
      throw error;
    }
  }
  
  private async callWhatsAppAPI(phoneNumber: string, message: string): Promise<boolean> {
    // TODO: Implement actual WhatsApp API integration
    // This is a placeholder for Twilio, MessageBird, or WhatsApp Business API
    
    if (!env.whatsappApiKey) {
      // In development, simulate success
      return Promise.resolve(true);
    }
    
    // Example with fetch (replace with actual API)
    try {
      const response = await fetch(`${env.whatsappApiUrl}/send`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.whatsappApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: phoneNumber,
          message: message,
        }),
      });
      
      return response.ok;
    } catch (error) {
      return false;
    }
  }
  
  async getMessages(orderId: string) {
    await this.ordersService.getById(orderId); // Verify order exists
    
    const messages = await prisma.whatsAppMessage.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });
    
    return messages;
  }
}

