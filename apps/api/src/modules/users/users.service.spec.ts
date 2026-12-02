import { BadRequestException, ConflictException } from '@nestjs/common';
import { UserRole } from '@ssm/shared-types';
import { Repository } from 'typeorm';
import { Team } from '../teams/entities/team.entity';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const actor = {
    id: '1',
    uuid: 'admin-uuid',
    name: 'Admin',
    email: 'admin@primateknik.demo',
    role: UserRole.ADMIN,
    teamId: null,
    isActive: true,
  };

  it('prevents an admin from deactivating their own account', async () => {
    const mockUserRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: '1',
        uuid: 'admin-uuid',
        role: UserRole.ADMIN,
        isActive: true,
        tokenVersion: 1,
      }),
    } as unknown as Repository<User>;
    const mockTeamRepo = {} as unknown as Repository<Team>;

    const service = new UsersService(mockUserRepo, mockTeamRepo);

    await expect(
      service.update('admin-uuid', { isActive: false }, actor),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents an admin from demoting their own role', async () => {
    const mockUserRepo = {
      findOne: jest.fn().mockResolvedValue({
        id: '1',
        uuid: 'admin-uuid',
        role: UserRole.ADMIN,
        isActive: true,
        tokenVersion: 1,
      }),
    } as unknown as Repository<User>;
    const mockTeamRepo = {} as unknown as Repository<Team>;

    const service = new UsersService(mockUserRepo, mockTeamRepo);

    await expect(
      service.update('admin-uuid', { role: UserRole.REQUESTER }, actor),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects duplicate email on create with ConflictException', async () => {
    const qb = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue({ id: '99' }),
    };
    const mockUserRepo = {
      createQueryBuilder: jest.fn().mockReturnValue(qb),
    } as unknown as Repository<User>;
    const mockTeamRepo = {} as unknown as Repository<Team>;

    const service = new UsersService(mockUserRepo, mockTeamRepo);

    await expect(
      service.create({
        name: 'Duplicate',
        email: 'admin@primateknik.demo',
        password: 'DemoPassword123!',
        role: UserRole.REQUESTER,
      }),
    ).rejects.toThrow(ConflictException);
  });
});
