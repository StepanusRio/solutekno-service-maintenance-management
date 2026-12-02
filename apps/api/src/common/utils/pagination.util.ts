import { PaginatedResponse } from '@ssm/shared-types';
import { ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import { PaginationQueryDto } from '../dto/pagination-query.dto';

export async function paginateQueryBuilder<TEntity extends ObjectLiteral, TOut>(
  qb: SelectQueryBuilder<TEntity>,
  query: Pick<PaginationQueryDto, 'page' | 'limit'>,
  mapper: (entity: TEntity) => TOut,
): Promise<PaginatedResponse<TOut>> {
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;

  const [entities, total] = await qb
    .skip((page - 1) * limit)
    .take(limit)
    .getManyAndCount();

  return {
    data: entities.map(mapper),
    meta: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}
