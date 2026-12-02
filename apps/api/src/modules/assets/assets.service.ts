import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AssetCondition,
  AssetSummary,
  AssetWorkOrderSummary,
  PaginatedResponse,
} from '@ssm/shared-types';
import { Repository } from 'typeorm';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { paginateQueryBuilder } from '../../common/utils/pagination.util';
import { Category } from '../categories/entities/category.entity';
import { WorkOrder } from '../work-orders/entities/work-order.entity';
import { CreateAssetDto, QueryAssetsDto, UpdateAssetDto } from './dto/asset.dto';
import { Asset } from './entities/asset.entity';

@Injectable()
export class AssetsService {
  constructor(
    @InjectRepository(Asset)
    private readonly assetRepository: Repository<Asset>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(WorkOrder)
    private readonly workOrderRepository: Repository<WorkOrder>,
  ) {}

  toSummary(asset: Asset): AssetSummary {
    return {
      uuid: asset.uuid,
      assetCode: asset.assetCode,
      name: asset.name,
      location: asset.location,
      condition: asset.condition,
      description: asset.description,
      category: asset.category
        ? { uuid: asset.category.uuid, name: asset.category.name }
        : null,
      createdAt: asset.createdAt.toISOString(),
      updatedAt: asset.updatedAt.toISOString(),
    };
  }

  async findAll(query: QueryAssetsDto): Promise<PaginatedResponse<AssetSummary>> {
    const qb = this.assetRepository
      .createQueryBuilder('asset')
      .leftJoinAndSelect('asset.category', 'category');

    if (query.condition) {
      qb.andWhere('asset.condition = :condition', {
        condition: query.condition,
      });
    }

    if (query.categoryUuid) {
      qb.andWhere('category.uuid = :categoryUuid', {
        categoryUuid: query.categoryUuid,
      });
    }

    if (query.search?.trim()) {
      qb.andWhere(
        '(asset.assetCode ILIKE :search OR asset.name ILIKE :search OR asset.location ILIKE :search)',
        { search: `%${query.search.trim()}%` },
      );
    }

    const sortColumn =
      query.sortBy === 'assetCode'
        ? 'asset.assetCode'
        : query.sortBy === 'name'
          ? 'asset.name'
          : 'asset.createdAt';
    qb.orderBy(sortColumn, query.sortOrder ?? 'DESC');

    return paginateQueryBuilder(qb, query, (asset) => this.toSummary(asset));
  }

  async findOneByUuid(uuid: string): Promise<AssetSummary> {
    const asset = await this.assetRepository.findOne({
      where: { uuid },
      relations: { category: true },
    });
    if (!asset) {
      throw new NotFoundException('Asset not found');
    }
    return this.toSummary(asset);
  }

  async findWorkOrdersByAssetUuid(
    uuid: string,
    query: PaginationQueryDto,
  ): Promise<PaginatedResponse<AssetWorkOrderSummary>> {
    const asset = await this.assetRepository.findOne({ where: { uuid } });
    if (!asset) {
      throw new NotFoundException('Asset not found');
    }

    const qb = this.workOrderRepository
      .createQueryBuilder('wo')
      .where('wo.assetId = :assetId', { assetId: asset.id })
      .orderBy('wo.createdAt', query.sortOrder ?? 'DESC');

    return paginateQueryBuilder(qb, query, (wo) => ({
      uuid: wo.uuid,
      workOrderNumber: wo.workOrderNumber,
      subject: wo.subject,
      status: wo.status,
      priority: wo.priority,
      createdAt: wo.createdAt.toISOString(),
      resolvedAt: wo.resolvedAt ? wo.resolvedAt.toISOString() : null,
      closedAt: wo.closedAt ? wo.closedAt.toISOString() : null,
    }));
  }

  async create(dto: CreateAssetDto): Promise<AssetSummary> {
    await this.ensureUniqueAssetCode(dto.assetCode);
    const categoryId = await this.resolveCategoryId(dto.categoryUuid);

    const saved = await this.assetRepository.save(
      this.assetRepository.create({
        assetCode: dto.assetCode,
        name: dto.name,
        categoryId,
        location: dto.location,
        condition: dto.condition ?? AssetCondition.OPERATIONAL,
        description: dto.description ?? null,
      }),
    );

    return this.findOneByUuid(saved.uuid);
  }

  async update(uuid: string, dto: UpdateAssetDto): Promise<AssetSummary> {
    const asset = await this.assetRepository.findOne({
      where: { uuid },
      relations: { category: true },
    });
    if (!asset) {
      throw new NotFoundException('Asset not found');
    }

    if (
      dto.assetCode !== undefined &&
      dto.assetCode.toLowerCase() !== asset.assetCode.toLowerCase()
    ) {
      await this.ensureUniqueAssetCode(dto.assetCode, asset.id);
      asset.assetCode = dto.assetCode;
    }

    if (dto.name !== undefined) {
      asset.name = dto.name;
    }

    if (dto.location !== undefined) {
      asset.location = dto.location;
    }

    if (dto.condition !== undefined) {
      asset.condition = dto.condition;
    }

    if (dto.description !== undefined) {
      asset.description = dto.description;
    }

    if (dto.categoryUuid !== undefined) {
      asset.categoryId = await this.resolveCategoryId(dto.categoryUuid);
      asset.category = null;
    }

    await this.assetRepository.save(asset);
    return this.findOneByUuid(asset.uuid);
  }

  private async ensureUniqueAssetCode(
    assetCode: string,
    excludeId?: string,
  ): Promise<void> {
    const qb = this.assetRepository
      .createQueryBuilder('asset')
      .where('LOWER(asset.assetCode) = :assetCode', {
        assetCode: assetCode.trim().toLowerCase(),
      });

    if (excludeId) {
      qb.andWhere('asset.id <> :excludeId', { excludeId });
    }

    const existing = await qb.getOne();
    if (existing) {
      throw new ConflictException(`Asset code "${assetCode}" already exists`);
    }
  }

  private async resolveCategoryId(
    categoryUuid: string | null | undefined,
  ): Promise<string | null> {
    if (!categoryUuid) {
      return null;
    }
    const category = await this.categoryRepository.findOne({
      where: { uuid: categoryUuid },
    });
    if (!category) {
      throw new NotFoundException('Referenced category not found');
    }
    return category.id;
  }
}
