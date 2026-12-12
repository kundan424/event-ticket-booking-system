import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Role } from '../generated/prisma/enums';
import { UserRecord, UsersRepository } from '../users/users.repository';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  accessToken: string;
  user: SafeUser;
}

/**
 * Handles user registration, credential verification, and JWT token creation.
 */
@Injectable()
export class AuthService {
  private static readonly SALT_ROUNDS = 10;

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Registers a standard USER account, hashes their password, and issues a JWT.
   */
  async register(dto: RegisterDto): Promise<AuthResponse> {
    // Normalize inputs so duplicate checks are case-insensitive and whitespace-free
    const normalizedEmail = dto.email.trim().toLowerCase();
    const trimmedName = dto.name.trim();

    // Prevent duplicate registrations before hashing to fail fast with 409 Conflict
    const existingUser = await this.usersRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new ConflictException('A user with this email already exists');
    }

    // Hash the plain-text password with a per-user salt before saving
    const passwordHash = await bcrypt.hash(
      dto.password,
      AuthService.SALT_ROUNDS,
    );

    // Always force self-registered accounts to USER role (never trust client role input)
    const createdUser = await this.usersRepository.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
      role: Role.USER,
    });

    return this.buildAuthResponse(createdUser);
  }

  /**
   * Verifies email and password, returning a fresh JWT if credentials match.
   */
  async login(dto: LoginDto): Promise<AuthResponse> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.usersRepository.findByEmail(normalizedEmail);

    // Return the same 401 message whether email or password fails to avoid leaking accounts
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  /**
   * Signs a JWT containing the user's identity and role, and strips passwordHash.
   */
  private buildAuthResponse(user: UserRecord): AuthResponse {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}
