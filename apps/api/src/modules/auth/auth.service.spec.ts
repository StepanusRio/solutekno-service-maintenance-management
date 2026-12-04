import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@ssm/shared-types';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let authService: AuthService;
  let mockUserRepo: {
    createQueryBuilder: jest.Mock;
    findOne: jest.Mock;
    increment: jest.Mock;
    update: jest.Mock;
  };
  let mockJwtService: {
    signAsync: jest.Mock;
    verifyAsync: jest.Mock;
  };
  let mockConfigService: {
    getOrThrow: jest.Mock;
  };

  beforeEach(() => {
    mockUserRepo = {
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
      increment: jest.fn().mockResolvedValue({ affected: 1 }),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    mockJwtService = {
      signAsync: jest
        .fn()
        .mockResolvedValueOnce('access-jwt')
        .mockResolvedValueOnce('refresh-jwt'),
      verifyAsync: jest.fn(),
    };
    mockConfigService = {
      getOrThrow: jest.fn().mockReturnValue({
        accessSecret: 'access-secret',
        refreshSecret: 'refresh-secret',
        accessExpiresIn: '15m',
        refreshExpiresIn: '7d',
        cookieSecure: false,
      }),
    };

    authService = new AuthService(
      mockUserRepo as unknown as Repository<User>,
      mockJwtService as unknown as JwtService,
      mockConfigService as unknown as ConfigService,
    );
  });

  it('authenticates active user and returns AuthUser without passwordHash', async () => {
    const hash = await bcrypt.hash('DemoPassword123!', 4);
    const qb = {
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue({
        id: '1',
        uuid: 'u-1',
        name: 'Admin',
        email: 'admin@primateknik.demo',
        passwordHash: hash,
        role: UserRole.ADMIN,
        teamId: null,
        isActive: true,
        tokenVersion: 1,
      }),
    };
    mockUserRepo.createQueryBuilder.mockReturnValue(qb);

    const result = await authService.login({
      email: 'Admin@PrimaTeknik.demo',
      password: 'DemoPassword123!',
    });

    expect(result.accessToken).toBe('access-jwt');
    expect(result.refreshToken).toBe('refresh-jwt');
    expect(result.user.email).toBe('admin@primateknik.demo');
    expect((result.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();
  });

  it('rejects invalid password', async () => {
    const hash = await bcrypt.hash('CorrectPass', 4);
    const qb = {
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue({
        id: '1',
        email: 'admin@primateknik.demo',
        passwordHash: hash,
        isActive: true,
      }),
    };
    mockUserRepo.createQueryBuilder.mockReturnValue(qb);

    await expect(
      authService.login({
        email: 'admin@primateknik.demo',
        password: 'WrongPassword',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects refresh when tokenVersion has been incremented (logged out)', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({
      sub: '1',
      uuid: 'u-1',
      email: 'admin@primateknik.demo',
      role: UserRole.ADMIN,
      tokenVersion: 1,
    });
    mockUserRepo.findOne.mockResolvedValue({
      id: '1',
      isActive: true,
      tokenVersion: 2,
    });

    await expect(authService.refresh('stale-refresh-token')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('increments tokenVersion on logout', async () => {
    await authService.logout('1');
    expect(mockUserRepo.increment).toHaveBeenCalledWith(
      { id: '1' },
      'tokenVersion',
      1,
    );
  });

  it('changes password, hashes new password, increments tokenVersion, and issues fresh tokens', async () => {
    const oldHash = await bcrypt.hash('OldPassword123!', 10);
    const qb = {
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue({
        id: '1',
        uuid: 'u-1',
        name: 'Admin',
        email: 'admin@primateknik.demo',
        role: UserRole.ADMIN,
        teamId: null,
        isActive: true,
        tokenVersion: 3,
        passwordHash: oldHash,
      }),
    };
    mockUserRepo.createQueryBuilder.mockReturnValue(qb);
    mockUserRepo.update.mockResolvedValue({ affected: 1 });

    const session = await authService.changePassword('1', {
      currentPassword: 'OldPassword123!',
      newPassword: 'NewPassword456!',
    });

    expect(mockUserRepo.update).toHaveBeenCalledWith(
      { id: '1' },
      expect.objectContaining({
        tokenVersion: 4,
        passwordHash: expect.any(String),
      }),
    );
    const updatePayload = mockUserRepo.update.mock.calls[0]?.[1] as {
      passwordHash: string;
    };
    expect(
      await bcrypt.compare('NewPassword456!', updatePayload.passwordHash),
    ).toBe(true);
    expect(session.accessToken).toBeDefined();
    expect(session.refreshToken).toBeDefined();
  });

  it('rejects changePassword when current password is incorrect', async () => {
    const oldHash = await bcrypt.hash('OldPassword123!', 10);
    const qb = {
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue({
        id: '1',
        isActive: true,
        tokenVersion: 1,
        passwordHash: oldHash,
      }),
    };
    mockUserRepo.createQueryBuilder.mockReturnValue(qb);

    await expect(
      authService.changePassword('1', {
        currentPassword: 'WrongPassword!',
        newPassword: 'NewPassword456!',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects changePassword when new password matches current password', async () => {
    const oldHash = await bcrypt.hash('SamePassword123!', 10);
    const qb = {
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue({
        id: '1',
        isActive: true,
        tokenVersion: 1,
        passwordHash: oldHash,
      }),
    };
    mockUserRepo.createQueryBuilder.mockReturnValue(qb);

    await expect(
      authService.changePassword('1', {
        currentPassword: 'SamePassword123!',
        newPassword: 'SamePassword123!',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
