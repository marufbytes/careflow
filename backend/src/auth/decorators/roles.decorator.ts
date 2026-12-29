import { SetMetadata } from '@nestjs/common';
import { Role } from '@prisma/client';

export const ROLES_KEY = 'roles';

// Usage: @Roles(Role.OWNER, Role.DOCTOR)
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
