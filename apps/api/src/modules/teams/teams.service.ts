import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PaginatedResponse, TeamSummary } from '@ssm/shared-types';
import { Repository } from 'typeorm';
import { paginateQueryBuilder } from '../../common/utils/pagination.util';
import { CreateTeamDto, QueryTeamsDto, UpdateTeamDto } from './dto/team.dto';
import { Team } from './entities/team.entity';

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team)
    private readonly teamRepository: Repository<Team>,
  ) {}

  toSummary(team: Team): TeamSummary {
    return {
      uuid: team.uuid,
      name: team.name,
      description: team.description,
      isActive: team.isActive,
      createdAt: team.createdAt.toISOString(),
      updatedAt: team.updatedAt.toISOString(),
    };
  }

  async findAll(query: QueryTeamsDto): Promise<PaginatedResponse<TeamSummary>> {
    const qb = this.teamRepository.createQueryBuilder('team');

    if (query.isActive !== undefined) {
      qb.andWhere('team.isActive = :isActive', { isActive: query.isActive });
    }

    if (query.search?.trim()) {
      qb.andWhere('team.name ILIKE :search', {
        search: `%${query.search.trim()}%`,
      });
    }

    const sortColumn = query.sortBy === 'createdAt' ? 'team.createdAt' : 'team.name';
    qb.orderBy(sortColumn, query.sortOrder ?? 'ASC');

    return paginateQueryBuilder(qb, query, (team) => this.toSummary(team));
  }

  async findOneByUuid(uuid: string): Promise<TeamSummary> {
    const team = await this.teamRepository.findOne({ where: { uuid } });
    if (!team) {
      throw new NotFoundException('Team not found');
    }
    return this.toSummary(team);
  }

  async create(dto: CreateTeamDto): Promise<TeamSummary> {
    await this.ensureUniqueName(dto.name);
    const saved = await this.teamRepository.save(
      this.teamRepository.create({
        name: dto.name,
        description: dto.description ?? null,
        isActive: dto.isActive ?? true,
      }),
    );
    return this.toSummary(saved);
  }

  async update(uuid: string, dto: UpdateTeamDto): Promise<TeamSummary> {
    const team = await this.teamRepository.findOne({ where: { uuid } });
    if (!team) {
      throw new NotFoundException('Team not found');
    }

    if (dto.name !== undefined && dto.name.toLowerCase() !== team.name.toLowerCase()) {
      await this.ensureUniqueName(dto.name, team.id);
      team.name = dto.name;
    }

    if (dto.description !== undefined) {
      team.description = dto.description;
    }

    if (dto.isActive !== undefined) {
      team.isActive = dto.isActive;
    }

    const saved = await this.teamRepository.save(team);
    return this.toSummary(saved);
  }

  private async ensureUniqueName(name: string, excludeId?: string): Promise<void> {
    const qb = this.teamRepository
      .createQueryBuilder('team')
      .where('LOWER(team.name) = :name', { name: name.trim().toLowerCase() });

    if (excludeId) {
      qb.andWhere('team.id <> :excludeId', { excludeId });
    }

    const existing = await qb.getOne();
    if (existing) {
      throw new ConflictException(`Team "${name}" already exists`);
    }
  }
}
