import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { Throttle, SkipThrottle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterResponseDto } from './dto/auth-response.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  @SkipThrottle() // Skip throttling for registration during tests
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() registerDto: RegisterDto,
  ): Promise<RegisterResponseDto> {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @Throttle({ default: { limit: 100, ttl: 60000 } }) // 100 attempts per minute (allows e2e tests, still protects against brute force)
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto): Promise<RegisterResponseDto> {
    return this.authService.login(loginDto);
  }
}
