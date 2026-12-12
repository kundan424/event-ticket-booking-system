import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '../../generated/prisma/enums';
import { JwtAuthGuard } from './jwt-auth.guard';

/**
 * Helper to build a minimal NestJS HTTP ExecutionContext around a request object.
 */
function createHttpContext(request: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtService: JwtService;

  beforeEach(() => {
    jwtService = new JwtService({ secret: 'test-jwt-secret' });
    guard = new JwtAuthGuard(jwtService);
  });

  it('throws UnauthorizedException when Authorization header is missing', async () => {
    const context = createHttpContext({ headers: {} });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws UnauthorizedException when Authorization header is not a Bearer token', async () => {
    const context = createHttpContext({
      headers: { authorization: 'Basic abc123' },
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws UnauthorizedException when token is invalid or signed with wrong secret', async () => {
    const badToken = new JwtService({ secret: 'wrong-secret' }).sign({
      sub: 'user-1',
      email: 'alice@example.com',
      role: Role.USER,
    });
    const context = createHttpContext({
      headers: { authorization: `Bearer ${badToken}` },
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('verifies a valid Bearer token and attaches user info to request.user', async () => {
    const validToken = jwtService.sign({
      sub: 'user-42',
      email: 'admin@example.com',
      role: Role.ADMIN,
    });
    const request: Record<string, unknown> = {
      headers: { authorization: `Bearer ${validToken}` },
    };

    const allowed = await guard.canActivate(createHttpContext(request));

    expect(allowed).toBe(true);
    expect(request.user).toEqual({
      userId: 'user-42',
      email: 'admin@example.com',
      role: Role.ADMIN,
    });
  });
});
