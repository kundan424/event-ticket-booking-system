import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Role } from '../generated/prisma/enums';
import { UsersRepository, UserRecord } from '../users/users.repository';
import { AuthService } from './auth.service';

/**
 * Simple in-memory fake repository to test AuthService business logic
 * without needing a live database in unit tests.
 */
class InMemoryUsersRepository implements Pick<
  UsersRepository,
  'findByEmail' | 'findById' | 'create'
> {
  private readonly users: UserRecord[] = [];

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.users.find((user) => user.email === email) ?? null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.users.find((user) => user.id === id) ?? null;
  }

  async create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role?: Role;
  }): Promise<UserRecord> {
    const now = new Date();
    const record: UserRecord = {
      id: `user-${this.users.length + 1}`,
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: data.role ?? Role.USER,
      createdAt: now,
      updatedAt: now,
    };
    this.users.push(record);
    return record;
  }
}

describe('AuthService - register', () => {
  let authService: AuthService;
  let usersRepository: InMemoryUsersRepository;
  let jwtService: JwtService;

  beforeEach(() => {
    usersRepository = new InMemoryUsersRepository();
    jwtService = new JwtService({ secret: 'test-jwt-secret' });
    authService = new AuthService(
      usersRepository as unknown as UsersRepository,
      jwtService,
    );
  });

  it('registers a new user with a hashed password, normalized email, and JWT token', async () => {
    const result = await authService.register({
      name: '  Alice Johnson  ',
      email: '  Alice@Example.com ',
      password: 'password123',
    });

    // Safe user view should be returned without passwordHash
    expect(result.user).toEqual({
      id: 'user-1',
      name: 'Alice Johnson',
      email: 'alice@example.com',
      role: Role.USER,
    });
    expect(result.user).not.toHaveProperty('passwordHash');

    // Stored password must be hashed, never saved in plain text
    const storedUser = await usersRepository.findByEmail('alice@example.com');
    expect(storedUser).not.toBeNull();
    expect(storedUser?.passwordHash).not.toBe('password123');
    expect(
      await bcrypt.compare('password123', storedUser!.passwordHash),
    ).toBe(true);

    // JWT payload must carry user id, email, and role
    const payload = jwtService.verify<{
      sub: string;
      email: string;
      role: Role;
    }>(result.accessToken);
    expect(payload.sub).toBe('user-1');
    expect(payload.email).toBe('alice@example.com');
    expect(payload.role).toBe(Role.USER);
  });

  it('throws ConflictException when email is already registered', async () => {
    await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });

    await expect(
      authService.register({
        name: 'Alice Duplicate',
        email: 'ALICE@example.com',
        password: 'password456',
      }),
    ).rejects.toThrow(ConflictException);
  });
});

describe('AuthService - login', () => {
  let authService: AuthService;
  let usersRepository: InMemoryUsersRepository;
  let jwtService: JwtService;

  beforeEach(() => {
    usersRepository = new InMemoryUsersRepository();
    jwtService = new JwtService({ secret: 'test-jwt-secret' });
    authService = new AuthService(
      usersRepository as unknown as UsersRepository,
      jwtService,
    );
  });

  it('logs in a user with valid credentials and returns a JWT with their role', async () => {
    const passwordHash = await bcrypt.hash('adminpass123', 10);
    await usersRepository.create({
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash,
      role: Role.ADMIN,
    });

    const result = await authService.login({
      email: '  ADMIN@example.com ',
      password: 'adminpass123',
    });

    expect(result.user).toEqual({
      id: 'user-1',
      name: 'Admin User',
      email: 'admin@example.com',
      role: Role.ADMIN,
    });
    expect(result.user).not.toHaveProperty('passwordHash');

    const payload = jwtService.verify<{
      sub: string;
      email: string;
      role: Role;
    }>(result.accessToken);
    expect(payload.sub).toBe('user-1');
    expect(payload.role).toBe(Role.ADMIN);
  });

  it('throws UnauthorizedException when user email does not exist', async () => {
    await expect(
      authService.login({
        email: 'missing@example.com',
        password: 'password123',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('throws UnauthorizedException when password is incorrect', async () => {
    await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'correct-password',
    });

    await expect(
      authService.login({
        email: 'alice@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
