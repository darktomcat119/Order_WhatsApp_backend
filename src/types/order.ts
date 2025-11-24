import { OrderStatus, NotificationMethod } from '@prisma/client';

export interface OrderCreateInput {
  customerPhone: string;
  customerName?: string;
  supplier: string;
  productReference: string;
  quantity: number;
  price: number;
  observations?: string;
}

export interface OrderUpdateInput {
  customerPhone?: string;
  customerName?: string;
  supplier?: string;
  productReference?: string;
  quantity?: number;
  price?: number;
  observations?: string;
}

export interface OrderStatusUpdateInput {
  status: OrderStatus;
  notificationMethod?: NotificationMethod;
}

export interface OrderFilters {
  page?: number;
  limit?: number;
  status?: OrderStatus;
  search?: string;
  supplier?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

