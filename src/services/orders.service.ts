import { OrderStatus, Prisma } from '@prisma/client';
import prisma from '../config/database';
import { OrderCreateInput, OrderUpdateInput, OrderFilters, OrderStatusUpdateInput } from '../types/order';
import { NotFoundError, ValidationError } from '../utils/errors';
import { calculatePagination } from '../utils/helpers';
import { AuditService } from './audit.service';

export class OrdersService {
  private auditService = new AuditService();
  
  async getAll(filters: OrderFilters, _userId: string) {
    const {
      page = 1,
      limit = 20,
      status,
      search,
      supplier,
      startDate,
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = filters;
    
    const skip = (page - 1) * limit;
    
    const where: Prisma.OrderWhereInput = {};
    
    if (status) {
      where.status = status;
    }
    
    if (supplier) {
      where.supplier = { contains: supplier };
    }
    
    if (search) {
      // MySQL doesn't support mode: 'insensitive', so we use contains which is case-insensitive by default in MySQL
      // For true case-insensitive search, we could use raw SQL with LOWER(), but contains should work for most cases
      where.OR = [
        { customerPhone: { contains: search } },
        { customerName: { contains: search } },
        { supplier: { contains: search } },
        { productReference: { contains: search } },
        { observations: { contains: search } },
      ];
    }
    
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        where.createdAt.lte = new Date(endDate);
      }
    }
    
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          createdBy: {
            select: {
              id: true,
              username: true,
              email: true,
            },
          },
        },
      }),
      prisma.order.count({ where }),
    ]);
    
    return {
      data: orders,
      meta: calculatePagination(page, limit, total),
    };
  }
  
  async getById(id: string) {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
      },
    });
    
    if (!order) {
      throw new NotFoundError('Order');
    }
    
    return order;
  }
  
  async create(data: OrderCreateInput, userId: string, ipAddress?: string) {
    const order = await prisma.order.create({
      data: {
        customerPhone: data.customerPhone,
        customerName: data.customerName,
        supplier: data.supplier,
        productReference: data.productReference,
        quantity: new Prisma.Decimal(data.quantity),
        price: new Prisma.Decimal(data.price),
        observations: data.observations,
        createdById: userId,
        status: 'PENDING',
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
      },
    });
    
    // Log creation in audit trail
    await this.auditService.log({
      orderId: order.id,
      userId,
      actionType: 'CREATE',
      ipAddress,
    });
    
    return order;
  }
  
  async update(id: string, data: OrderUpdateInput, userId: string, ipAddress?: string) {
    const existingOrder = await this.getById(id);
    
    // Track changes
    const changes: Array<{ field: string; oldValue: string; newValue: string }> = [];
    
    Object.keys(data).forEach((key) => {
      const field = key as keyof OrderUpdateInput;
      const oldValue = existingOrder[field];
      const newValue = data[field];
      
      if (oldValue !== undefined && newValue !== undefined && oldValue !== newValue) {
        changes.push({
          field,
          oldValue: String(oldValue),
          newValue: String(newValue),
        });
      }
    });
    
    const order = await prisma.order.update({
      where: { id },
      data: {
        ...(data.customerPhone && { customerPhone: data.customerPhone }),
        ...(data.customerName !== undefined && { customerName: data.customerName }),
        ...(data.supplier && { supplier: data.supplier }),
        ...(data.productReference && { productReference: data.productReference }),
        ...(data.quantity !== undefined && { quantity: new Prisma.Decimal(data.quantity) }),
        ...(data.price !== undefined && { price: new Prisma.Decimal(data.price) }),
        ...(data.observations !== undefined && { observations: data.observations }),
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
      },
    });
    
    // Log each change in audit trail
    for (const change of changes) {
      await this.auditService.log({
        orderId: id,
        userId,
        actionType: 'UPDATE',
        fieldName: change.field,
        oldValue: change.oldValue,
        newValue: change.newValue,
        ipAddress,
      });
    }
    
    return order;
  }
  
  async updateStatus(id: string, data: OrderStatusUpdateInput, userId: string) {
    const order = await this.getById(id);
    
    // Validate status transition
    const validTransitions: Record<OrderStatus, OrderStatus[]> = {
      PENDING: ['MERCHANDISE_RECEIVED'],
      MERCHANDISE_RECEIVED: ['CUSTOMER_NOTIFIED'],
      CUSTOMER_NOTIFIED: [], // Final state
    };
    
    if (!validTransitions[order.status].includes(data.status)) {
      throw new ValidationError(`Invalid status transition from ${order.status} to ${data.status}`);
    }
    
    // Require notification method when status is CUSTOMER_NOTIFIED
    if (data.status === 'CUSTOMER_NOTIFIED' && !data.notificationMethod) {
      throw new ValidationError('Notification method is required when status is CUSTOMER_NOTIFIED');
    }
    
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        status: data.status,
      },
    });
    
    // Log status change
    await prisma.orderStatusHistory.create({
      data: {
        orderId: id,
        userId,
        oldStatus: order.status,
        newStatus: data.status,
        notificationMethod: data.notificationMethod || null,
      },
    });
    
    return updatedOrder;
  }
  
  async getHistory(orderId: string) {
    await this.getById(orderId); // Verify order exists
    
    const history = await prisma.orderHistory.findMany({
      where: { orderId },
      orderBy: { timestamp: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    
    return history;
  }
  
  async getStatusHistory(orderId: string) {
    await this.getById(orderId); // Verify order exists
    
    const statusHistory = await prisma.orderStatusHistory.findMany({
      where: { orderId },
      orderBy: { timestamp: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });
    
    return statusHistory;
  }
}

