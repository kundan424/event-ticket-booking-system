import { SetMetadata } from '@nestjs/common';
import { Role } from '../../generated/prisma/enums';

export const ROLES_KEY = 'roles';

/**
 * Marks a controller or route handler with the roles allowed to access it
 * (similar to Spring Security's @PreAuthorize("hasRole(...)")).
 */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
