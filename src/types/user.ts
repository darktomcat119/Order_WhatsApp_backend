import { UserRole } from '@prisma/client';

export interface UserCreateInput {
  username: string;
  email: string;
  password: string;
  role?: UserRole; // Ignored in registration - always set to USER
}

export interface UserUpdateInput {
  username?: string;
  email?: string;
  password?: string;
  role?: UserRole;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
}

