import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from './roles.guard';
import { ROLES_KEY } from '../decorators/roles.decorator';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: jest.Mocked<Reflector>;

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() } as any;
    guard = new RolesGuard(reflector);
  });

  const contextFor = (role: Role) =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({ getRequest: () => ({ user: { role } }) }),
    }) as unknown as ExecutionContext;

  it('allows access when the user role matches the route roles', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.OWNER]);

    expect(guard.canActivate(contextFor(Role.OWNER))).toBe(true);
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(ROLES_KEY, [
      undefined,
      undefined,
    ]);
  });

  it.each([Role.OWNER, Role.DOCTOR])(
    'denies a patient access to a %s route',
    (requiredRole) => {
      reflector.getAllAndOverride.mockReturnValue([requiredRole]);

      expect(guard.canActivate(contextFor(Role.PATIENT))).toBe(false);
    },
  );
});
