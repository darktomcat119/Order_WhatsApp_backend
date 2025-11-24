import bcrypt from 'bcrypt';
import prisma from '../config/database';
import { NotFoundError, ConflictError, ForbiddenError } from '../utils/errors';
import { UserRole } from '@prisma/client';

export interface UserListQuery {
  page?: number;
  limit?: number;
  role?: UserRole;
}

export interface UserCreateInput {
  username: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface UserUpdateInput {
  email?: string;
  role?: UserRole;
  password?: string;
}

export interface UserResponse {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export class UsersService {
  async getAll(query: UserListQuery, requestingUserId: string): Promise<{ data: UserResponse[]; meta: any }> {
    // Check if requesting user is SUPER_ADMIN
    const requestingUser = await prisma.user.findUnique({
      where: { id: requestingUserId },
    });

    if (!requestingUser || requestingUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenError('Only SUPER_ADMIN can view users');
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.role) {
      where.role = query.role;
    }
    // Filter out soft-deleted users (those with __DELETED_ prefix)
    // Using NOT with contains pattern for MySQL compatibility
    where.NOT = {
      username: {
        contains: '__DELETED_',
      },
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      data: users,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getById(id: string, requestingUserId: string): Promise<UserResponse> {
    // Check if requesting user is SUPER_ADMIN
    const requestingUser = await prisma.user.findUnique({
      where: { id: requestingUserId },
    });

    if (!requestingUser || requestingUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenError('Only SUPER_ADMIN can view users');
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Check if user is soft-deleted
    if (user.username.startsWith('__DELETED_')) {
      throw new NotFoundError('User not found');
    }

    return user;
  }

  async create(data: UserCreateInput, requestingUserId: string): Promise<UserResponse> {
    // Check if requesting user is SUPER_ADMIN
    const requestingUser = await prisma.user.findUnique({
      where: { id: requestingUserId },
    });

    if (!requestingUser || requestingUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenError('Only SUPER_ADMIN can create users');
    }

    // Check if user exists (excluding soft-deleted users)
    const existingUser = await prisma.user.findFirst({
      where: {
        AND: [
          {
            OR: [{ username: data.username }, { email: data.email }],
          },
          {
            NOT: {
              username: {
                contains: '__DELETED_',
              },
            },
          },
        ],
      },
    });

    if (existingUser) {
      throw new ConflictError('Username or email already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        passwordHash,
        role: data.role || 'USER',
      },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  }

  async update(id: string, data: UserUpdateInput, requestingUserId: string): Promise<UserResponse> {
    // Get requesting user
    const requestingUser = await prisma.user.findUnique({
      where: { id: requestingUserId },
    });

    if (!requestingUser) {
      throw new ForbiddenError('Requesting user not found');
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundError('User not found');
    }

    // Check if user is soft-deleted
    if (existingUser.username.startsWith('__DELETED_')) {
      throw new NotFoundError('User not found');
    }

    // Authorization: Users can only update themselves, SUPER_ADMIN can update anyone
    const isUpdatingSelf = id === requestingUserId;
    const isSuperAdmin = requestingUser.role === 'SUPER_ADMIN';

    if (!isUpdatingSelf && !isSuperAdmin) {
      throw new ForbiddenError('You can only update your own profile');
    }

    // Prepare update data
    const updateData: any = {};
    if (data.email !== undefined) {
      // Check if email is already taken by another user (excluding soft-deleted users)
      const emailUser = await prisma.user.findFirst({
        where: {
          AND: [
            { email: data.email },
            { NOT: { id } },
            {
              NOT: {
                username: {
                  contains: '__DELETED_',
                },
              },
            },
          ],
        },
      });
      if (emailUser) {
        throw new ConflictError('Email already exists');
      }
      updateData.email = data.email;
    }
    if (data.role !== undefined) {
      // Only SUPER_ADMIN can change roles (and cannot change their own role)
      if (!isSuperAdmin) {
        throw new ForbiddenError('Only SUPER_ADMIN can change user roles');
      }
      // Prevent SUPER_ADMIN from changing their own role
      if (isUpdatingSelf && data.role !== existingUser.role) {
        throw new ForbiddenError('You cannot change your own role');
      }
      updateData.role = data.role;
    }
    if (data.password !== undefined) {
      updateData.passwordHash = await bcrypt.hash(data.password, 10);
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  }

  async delete(id: string, requestingUserId: string): Promise<void> {
    // Check if requesting user is SUPER_ADMIN
    const requestingUser = await prisma.user.findUnique({
      where: { id: requestingUserId },
    });

    if (!requestingUser || requestingUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenError('Only SUPER_ADMIN can delete users');
    }

    // Prevent self-deletion
    if (id === requestingUserId) {
      throw new ForbiddenError('Cannot delete your own account');
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Soft delete: Instead of deleting, we'll mark the user as deleted by:
    // 1. Changing username and email to make them unique but indicate deletion
    // 2. This preserves audit trail while preventing login
    const deletedPrefix = `__DELETED_${Date.now()}_`;
    await prisma.user.update({
      where: { id },
      data: {
        username: `${deletedPrefix}${user.username}`,
        email: `${deletedPrefix}${user.email}`,
        // Optionally, you could also set a flag or add a deletedAt field in the schema
      },
    });
  }
}

