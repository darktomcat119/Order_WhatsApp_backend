import prisma from '../config/database';

interface AuditLogInput {
  orderId: string;
  userId: string;
  actionType: string;
  fieldName?: string;
  oldValue?: string;
  newValue?: string;
  ipAddress?: string;
}

export class AuditService {
  async log(data: AuditLogInput): Promise<void> {
    await prisma.orderHistory.create({
      data: {
        orderId: data.orderId,
        userId: data.userId,
        actionType: data.actionType,
        fieldName: data.fieldName || null,
        oldValue: data.oldValue || null,
        newValue: data.newValue || null,
        ipAddress: data.ipAddress || null,
      },
    });
  }
  
  async getLogs(filters: {
    page?: number;
    limit?: number;
    userId?: string;
    orderId?: string;
    actionType?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const {
      page = 1,
      limit = 50,
      userId,
      orderId,
      actionType,
      startDate,
      endDate,
    } = filters;
    
    const skip = (page - 1) * limit;
    
    const where: any = {};
    
    if (userId) where.userId = userId;
    if (orderId) where.orderId = orderId;
    if (actionType) where.actionType = actionType;
    
    if (startDate || endDate) {
      where.timestamp = {};
      if (startDate) where.timestamp.gte = new Date(startDate);
      if (endDate) where.timestamp.lte = new Date(endDate);
    }
    
    const [logs, total] = await Promise.all([
      prisma.orderHistory.findMany({
        where,
        skip,
        take: limit,
        orderBy: { timestamp: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              username: true,
            },
          },
          order: {
            select: {
              id: true,
              customerPhone: true,
              customerName: true,
            },
          },
        },
      }),
      prisma.orderHistory.count({ where }),
    ]);
    
    return {
      data: logs,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}

