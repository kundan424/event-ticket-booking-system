import { Body, Controller, Post } from '@nestjs/common';
import { AuthResponse, AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';

/**
 * Exposes public authentication endpoints under /api/auth.
 */
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Creates a new user account and returns a signed JWT access token.
   */
  @Post('register')
  register(@Body() dto: RegisterDto): Promise<AuthResponse> {
    return this.authService.register(dto);
  }
}
