import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@ssm/shared-types';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const createContext = (role?: UserRole): ExecutionContext =>
    ({
      getHandler: () => jest.fn(),
      getClass: () => jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: role ? { id: '1', role } : undefined,
        }),
      }),
    }) as unknown as ExecutionContext;

  it('allows access when no @Roles metadata is present', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext(UserRole.REQUESTER))).toBe(true);
  });

  it.each([
    [UserRole.ADMIN, [UserRole.ADMIN], true],
    [UserRole.SERVICE_MANAGER, [UserRole.ADMIN, UserRole.SERVICE_MANAGER], true],
    [UserRole.TECHNICIAN, [UserRole.TECHNICIAN], true],
    [UserRole.REQUESTER, [UserRole.REQUESTER], true],
  ])('allows %s when role is in %j', (userRole, allowedRoles, expected) => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(allowedRoles),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext(userRole))).toBe(expected);
  });

  it.each([
    [UserRole.REQUESTER, [UserRole.ADMIN]],
    [UserRole.TECHNICIAN, [UserRole.ADMIN, UserRole.SERVICE_MANAGER]],
    [UserRole.SERVICE_MANAGER, [UserRole.ADMIN]],
    [undefined, [UserRole.REQUESTER]],
  ])('throws ForbiddenException for %s when required %j', (userRole, allowedRoles) => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(allowedRoles),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createContext(userRole))).toThrow(
      ForbiddenException,
    );
  });
});
