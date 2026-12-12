import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Role } from '../../generated/prisma/enums';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: Role;
}

/**
 * Extracts the authenticated user attached to the request by JwtAuthGuard
 * (similar to Spring Security's @AuthenticationPrincipal).
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user: AuthenticatedUser }>();
    return request.user;
  },
);
