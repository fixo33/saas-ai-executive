import {
  Injectable,
  ConflictException,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { SubscriptionService } from '../subscription/subscription.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterResponseDto } from './dto/auth-response.dto';

interface JwtPayload {
  sub: string; // User ID
  tenant_id: string; // Tenant ID for isolation
  email: string; // User email
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private subscriptionService: SubscriptionService,
  ) {}

  /**
   * Sanitize user object by removing sensitive fields
   * @param user - User object from database
   * @returns User object without password_hash
   */
  private sanitizeUser(user: {
    id: string;
    tenantId: string;
    email: string;
    passwordHash: string;
    name: string;
    subscriptionStatus: string;
    subscriptionExpiresAt: Date | null;
    languagePreference: string;
    createdAt: Date;
    updatedAt: Date;
  }): Omit<typeof user, 'passwordHash'> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash: _, ...sanitizedUser } = user;
    return sanitizedUser;
  }

  async register(registerDto: RegisterDto): Promise<RegisterResponseDto> {
    const { email, password, name, company_name, language_preference } =
      registerDto;

    // Check if email already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    try {
      // Hash password with bcrypt (10 salt rounds)
      const passwordHash = await bcrypt.hash(password, 10);

      // Set up trial subscription using the subscription service
      const trialSubscription =
        this.subscriptionService.setupTrialSubscription();

      // Create Tenant, User, TenantLimits, TenantUsage atomically
      const result = await this.prisma.$transaction(async (prisma) => {
        // Step 1: Create Tenant
        const tenant = await prisma.tenant.create({
          data: {
            companyName: company_name,
          },
        });

        // Step 2: Create User with hashed password and trial subscription
        const user = await prisma.user.create({
          data: {
            tenantId: tenant.id,
            email,
            passwordHash,
            name,
            languagePreference: language_preference || 'es',
            subscriptionStatus: trialSubscription.subscriptionStatus,
            subscriptionExpiresAt: trialSubscription.subscriptionExpiresAt,
          },
        });

        // Step 3: Create TenantLimits with trial plan defaults
        await prisma.tenantLimits.create({
          data: {
            tenantId: tenant.id,
            planType: 'trial',
            maxDocuments: 15,
            maxMessagesPerMonth: 50,
            trialDurationDays: 7,
          },
        });

        // Step 4: Create TenantUsage initialized to 0
        await prisma.tenantUsage.create({
          data: {
            tenantId: tenant.id,
            documentsCount: 0,
            messagesThisMonth: 0,
            messagesTotal: 0,
            usageResetDate: new Date(),
          },
        });

        return { user, tenant };
      });

      // Generate JWT token
      const payload: JwtPayload = {
        sub: result.user.id,
        tenant_id: result.user.tenantId,
        email: result.user.email,
      };

      const access_token = this.jwtService.sign(payload);

      // Return sanitized user object (exclude passwordHash)
      return {
        user: this.sanitizeUser(result.user),
        access_token,
      };
    } catch (error) {
      // Log error for debugging (add proper logger in production)
      console.error('Registration error:', error);
      throw new InternalServerErrorException('Failed to register user');
    }
  }

  async login(loginDto: LoginDto): Promise<RegisterResponseDto> {
    const { email, password } = loginDto;

    try {
      // Retrieve user from database by email
      const user = await this.prisma.user.findUnique({
        where: { email },
      });

      // Throw UnauthorizedException if user not found
      if (!user) {
        // Security audit log: Failed login attempt - user not found
        console.warn(
          `[SECURITY] Failed login attempt for non-existent user: ${email} at ${new Date().toISOString()}`,
        );
        throw new UnauthorizedException('Invalid credentials');
      }

      // Verify password using bcrypt comparison
      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

      // Throw UnauthorizedException if password doesn't match
      if (!isPasswordValid) {
        // Security audit log: Failed login attempt - incorrect password
        console.warn(
          `[SECURITY] Failed login attempt for user: ${email} (user_id: ${user.id}) - incorrect password at ${new Date().toISOString()}`,
        );
        throw new UnauthorizedException('Invalid credentials');
      }

      // Security audit log: Successful login
      console.log(
        `[SECURITY] Successful login for user: ${email} (user_id: ${user.id}) at ${new Date().toISOString()}`,
      );

      // Generate JWT token with same payload structure as registration
      const payload: JwtPayload = {
        sub: user.id,
        tenant_id: user.tenantId,
        email: user.email,
      };

      const access_token = this.jwtService.sign(payload);

      // Create Session record in a transaction for atomicity
      // This ensures session creation is atomic and can be rolled back if it fails
      const tokenHash = await bcrypt.hash(access_token, 10);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

      await this.prisma.$transaction(async (prisma) => {
        await prisma.session.create({
          data: {
            userId: user.id,
            tokenHash,
            expiresAt,
          },
        });
      });

      // Return sanitized user object (exclude passwordHash)
      return {
        user: this.sanitizeUser(user),
        access_token,
      };
    } catch (error) {
      // Re-throw UnauthorizedException (don't wrap it)
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      // Log and wrap unexpected errors
      console.error('Login error:', error);
      throw new InternalServerErrorException('Failed to login');
    }
  }
}
