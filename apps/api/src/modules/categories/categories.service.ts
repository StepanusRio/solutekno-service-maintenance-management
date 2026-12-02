import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CategorySummary, PaginatedResponse } from '@ssm/shared-types';
import { Repository } from 'typeorm';
import { paginateQueryBuilder } from '../../common/utils/pagination.util';
import {
  CreateCategoryDto,
  QueryCategoriesDto,
  UpdateCategoryDto,
} from './dto/category.dto';
import { Category } from './entities/category.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  toSummary(category: Category): CategorySummary {
    return {
      uuid: category.uuid,
      name: category.name,
      description: category.description,
      isActive: category.isActive,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
    };
  }

  async findAll(
    query: QueryCategoriesDto,
  ): Promise<PaginatedResponse<CategorySummary>> {
    const qb = this.categoryRepository.createQueryBuilder('category');

    if (query.isActive !== undefined) {
      qb.andWhere('category.isActive = :isActive', {
        isActive: query.isActive,
      });
    }

    if (query.search?.trim()) {
      qb.andWhere('category.name ILIKE :search', {
        search: `%${query.search.trim()}%`,
      });
    }

    const sortColumn =
      query.sortBy === 'createdAt' ? 'category.createdAt' : 'category.name';
    qb.orderBy(sortColumn, query.sortOrder ?? 'ASC');

    return paginateQueryBuilder(qb, query, (category) =>
      this.toSummary(category),
    );
  }

  async findOneByUuid(uuid: string): Promise<CategorySummary> {
    const category = await this.categoryRepository.findOne({ where: { uuid } });
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return this.toSummary(category);
  }

  async create(dto: CreateCategoryDto): Promise<CategorySummary> {
    await this.ensureUniqueName(dto.name);
    const saved = await this.categoryRepository.save(
      this.categoryRepository.create({
        name: dto.name,
        description: dto.description ?? null,
        isActive: dto.isActive ?? true,
      }),
    );
    return this.toSummary(saved);
  }

  async update(uuid: string, dto: UpdateCategoryDto): Promise<CategorySummary> {
    const category = await this.categoryRepository.findOne({ where: { uuid } });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (
      dto.name !== undefined &&
      dto.name.toLowerCase() !== category.name.toLowerCase()
    ) {
      await this.ensureUniqueName(dto.name, category.id);
      category.name = dto.name;
    }

    if (dto.description !== undefined) {
      category.description = dto.description;
    }

    if (dto.isActive !== undefined) {
      category.isActive = dto.isActive;
    }

    const saved = await this.categoryRepository.save(category);
    return this.toSummary(saved);
  }

  private async ensureUniqueName(
    name: string,
    excludeId?: string,
  ): Promise<void> {
    const qb = this.categoryRepository
      .createQueryBuilder('category')
      .where('LOWER(category.name) = :name', {
        name: name.trim().toLowerCase(),
      });

    if (excludeId) {
      qb.andWhere('category.id <> :excludeId', { excludeId });
    }

    const existing = await qb.getOne();
    if (existing) {
      throw new ConflictException(`Category "${name}" already exists`);
    }
  }
}
