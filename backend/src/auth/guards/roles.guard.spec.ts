import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../../generated/prisma/enums';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { RolesGuard } from './roles.guard';

/**
 * Helper to create an ExecutionContext with a handler, class, and attached user.
 */
function createRoleContext(
  user: { userId: string; email: string; role: Role } | undefined,
  handler: () => void = () => undefined,
  controllerClass: new () => unknown = class DummyController {},
): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => controllerClass,
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('allows access when no @Roles metadata is set on handler or class', () => {
    const context = createRoleContext({
      userId: 'user-1',
      email: 'user@example.com',
      role: Role.USER,
    });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('allows access when authenticated user has a matching required role', () => {
    const adminHandler = () => undefined;
    Reflect.defineMetadata(ROLES_KEY, [Role.ADMIN], adminHandler);

    const context = createRoleContext(
      { userId: 'admin-1', email: 'admin@example.com', role: Role.ADMIN },
      adminHandler,
    );

    expect(guard.canActivate(context)).toBe(true);
  });

  it('throws ForbiddenException when user role does not match required role', () => {
    const adminHandler = () => undefined;
    Reflect.defineMetadata(ROLES_KEY, [Role.ADMIN], adminHandler);

    const context = createRoleContext(
      { userId: 'user-1', email: 'user@example.com', role: Role.USER },
      adminHandler,
    );

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('throws ForbiddenException when request.user is missing on a role-restricted route', () => {
    const adminHandler = () => undefined;
    Reflect.defineMetadata(ROLES_KEY, [Role.ADMIN], adminHandler);

    const context = createRoleContext(undefined, adminHandler);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});


