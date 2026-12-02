import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthUser, PaginatedResponse, UserSummary } from '@ssm/shared-types';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { paginateQueryBuilder } from '../../common/utils/pagination.util';
import { Team } from '../teams/entities/team.entity';
import { CreateUserDto, QueryUsersDto, UpdateUserDto } from './dto/user.dto';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Team)
    private readonly teamRepository: Repository<Team>,
  ) {}

  toSummary(user: User): UserSummary {
    return {
      uuid: user.uuid,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      team: user.team ? { uuid: user.team.uuid, name: user.team.name } : null,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }

  async findAll(query: QueryUsersDto): Promise<PaginatedResponse<UserSummary>> {
    const qb = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.team', 'team');

    if (query.role) {
      qb.andWhere('user.role = :role', { role: query.role });
    }

    if (query.isActive !== undefined) {
      qb.andWhere('user.isActive = :isActive', { isActive: query.isActive });
    }

    if (query.teamUuid) {
      qb.andWhere('team.uuid = :teamUuid', { teamUuid: query.teamUuid });
    }

    if (query.search?.trim()) {
      qb.andWhere('(user.name ILIKE :search OR user.email ILIKE :search)', {
        search: `%${query.search.trim()}%`,
      });
    }

    const sortColumn =
      query.sortBy === 'name'
        ? 'user.name'
        : query.sortBy === 'email'
          ? 'user.email'
          : 'user.createdAt';
    qb.orderBy(sortColumn, query.sortOrder ?? 'DESC');

    return paginateQueryBuilder(qb, query, (user) => this.toSummary(user));
  }

  async findOneByUuid(uuid: string): Promise<UserSummary> {
    const user = await this.userRepository.findOne({
      where: { uuid },
      relations: { team: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.toSummary(user);
  }

  async create(dto: CreateUserDto): Promise<UserSummary> {
    await this.ensureUniqueEmail(dto.email);
    const teamId = await this.resolveTeamId(dto.teamUuid);
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const saved = await this.userRepository.save(
      this.userRepository.create({
        name: dto.name,
        email: dto.email,
        passwordHash,
        role: dto.role,
        teamId,
        isActive: dto.isActive ?? true,
      }),
    );

    return this.findOneByUuid(saved.uuid);
  }

  async update(
    uuid: string,
    dto: UpdateUserDto,
    actor: AuthUser,
  ): Promise<UserSummary> {
    const user = await this.userRepository.findOne({
      where: { uuid },
      relations: { team: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.uuid === actor.uuid) {
      if (dto.isActive === false) {
        throw new BadRequestException('Cannot deactivate your own account');
      }
      if (dto.role !== undefined && dto.role !== user.role) {
        throw new BadRequestException('Cannot change your own role');
      }
    }

    let shouldRevokeSessions = false;

    if (dto.email !== undefined && dto.email !== user.email) {
      await this.ensureUniqueEmail(dto.email, user.id);
      user.email = dto.email;
    }

    if (dto.name !== undefined) {
      user.name = dto.name;
    }

    if (dto.password !== undefined) {
      user.passwordHash = await bcrypt.hash(dto.password, 10);
      shouldRevokeSessions = true;
    }

    if (dto.role !== undefined && dto.role !== user.role) {
      user.role = dto.role;
      shouldRevokeSessions = true;
    }

    if (dto.isActive !== undefined && dto.isActive !== user.isActive) {
      user.isActive = dto.isActive;
      if (!dto.isActive) {
        shouldRevokeSessions = true;
      }
    }

    if (dto.teamUuid !== undefined) {
      user.teamId = await this.resolveTeamId(dto.teamUuid);
      user.team = null;
    }

    if (shouldRevokeSessions) {
      user.tokenVersion += 1;
    }

    await this.userRepository.save(user);
    return this.findOneByUuid(user.uuid);
  }

  private async ensureUniqueEmail(
    email: string,
    excludeId?: string,
  ): Promise<void> {
    const qb = this.userRepository
      .createQueryBuilder('user')
      .where('LOWER(user.email) = :email', {
        email: email.trim().toLowerCase(),
      });

    if (excludeId) {
      qb.andWhere('user.id <> :excludeId', { excludeId });
    }

    const existing = await qb.getOne();
    if (existing) {
      throw new ConflictException(`Email "${email}" is already in use`);
    }
  }

  private async resolveTeamId(
    teamUuid: string | null | undefined,
  ): Promise<string | null> {
    if (!teamUuid) {
      return null;
    }
    const team = await this.teamRepository.findOne({ where: { uuid: teamUuid } });
    if (!team || !team.isActive) {
      throw new NotFoundException('Referenced active team not found');
    }
    return team.id;
  }
}
