import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import prisma from '../config/database';
import { UserCreateInput, LoginInput, AuthUser } from '../types/user';
import { UnauthorizedError, ConflictError } from '../utils/errors';
import { JWTPayload } from '../middleware/auth';

export class AuthService {
  async register(data: UserCreateInput): Promise<AuthUser> {
    const { username, email, password, role } = data;
    
    // Prevent SUPER_ADMIN registration - only USER role allowed
    if (role === 'SUPER_ADMIN') {
      throw new ConflictError('SUPER_ADMIN role can only be created via database seeder');
    }
    
    // Check if user exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { email }],
      },
    });
    
    if (existingUser) {
      throw new ConflictError('Username or email already exists');
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    
    // Create user - always as USER role (SUPER_ADMIN only via seeder)
    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
        role: 'USER', // Force USER role, ignore any role passed in
      },
    });
    
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    };
  }
  
  async login(data: LoginInput): Promise<{ user: AuthUser; accessToken: string; refreshToken: string; expiresIn: number }> {
    const { email, password } = data;
    
    // Find user (excluding soft-deleted users)
    const user = await prisma.user.findFirst({
      where: {
        email,
        NOT: {
          email: {
            contains: '__DELETED_',
          },
        },
      },
    });
    
    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }
    
    // Verify password
    const isValid = await bcrypt.compare(password, user.passwordHash);
    
    if (!isValid) {
      throw new UnauthorizedError('Invalid credentials');
    }
    
    // Generate tokens
    const payload: JWTPayload = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    };
    
    const accessTokenOptions = {
      expiresIn: env.jwtExpiresIn,
    } as SignOptions;
    const accessToken = jwt.sign(payload, env.jwtSecret, accessTokenOptions);
    
    const refreshTokenOptions = {
      expiresIn: env.jwtRefreshExpiresIn,
    } as SignOptions;
    const refreshToken = jwt.sign(payload, env.jwtSecret, refreshTokenOptions);
    
    const expiresIn = parseInt(env.jwtExpiresIn.replace('m', '')) * 60; // Convert to seconds
    
    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      accessToken,
      refreshToken,
      expiresIn,
    };
  }
  
  async refreshToken(refreshToken: string): Promise<{ accessToken: string; expiresIn: number }> {
    try {
      const decoded = jwt.verify(refreshToken, env.jwtSecret) as JWTPayload;
      
      const payload: JWTPayload = {
        id: decoded.id,
        username: decoded.username,
        email: decoded.email,
        role: decoded.role,
      };
      
      const accessTokenOptions = {
        expiresIn: env.jwtExpiresIn,
      } as SignOptions;
      const accessToken = jwt.sign(payload, env.jwtSecret, accessTokenOptions);
      
      const expiresIn = parseInt(env.jwtExpiresIn.replace('m', '')) * 60;
      
      return { accessToken, expiresIn };
    } catch (error) {
      throw new UnauthorizedError('Invalid refresh token');
    }
  }
}

