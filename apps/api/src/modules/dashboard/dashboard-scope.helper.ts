import { BadRequestException } from '@nestjs/common';
import {
  AgingBucketKey,
  AuthUser,
  DashboardMeta,
  UserRole,
  WorkOrderStatus,
} from '@ssm/shared-types';
import { SelectQueryBuilder } from 'typeorm';
import { WorkOrder } from '../work-orders/entities/work-order.entity';
import { DashboardFilterQueryDto } from './dashboard-query.dto';

export const ACTIVE_BACKLOG_STATUSES: readonly WorkOrderStatus[] = [
  WorkOrderStatus.OPEN,
  WorkOrderStatus.ASSIGNED,
  WorkOrderStatus.IN_PROGRESS,
  WorkOrderStatus.ON_HOLD,
];

export interface ResolvedDateRange {
  start: Date | null;
  end: Date | null;
  startIso: string | null;
  endIso: string | null;
}

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function parseReportBoundary(
  raw: string | undefined,
  bound: 'start' | 'end',
): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const normalized = DATE_ONLY_REGEX.test(trimmed)
    ? `${trimmed}T${bound === 'start' ? '00:00:00.000' : '23:59:59.999'}+07:00`
    : trimmed;

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException(`Invalid date filter: ${raw}`);
  }
  return parsed;
}

export function resolveDateRange(
  query: DashboardFilterQueryDto,
): ResolvedDateRange {
  const rawStart = query.startDate ?? query.dateFrom;
  const rawEnd = query.endDate ?? query.dateTo;

  const start = parseReportBoundary(rawStart, 'start');
  const end = parseReportBoundary(rawEnd, 'end');

  if (start && end && start.getTime() > end.getTime()) {
    throw new BadRequestException('startDate must be before or equal to endDate.');
  }

  return {
    start,
    end,
    startIso: start ? start.toISOString() : null,
    endIso: end ? end.toISOString() : null,
  };
}

export function buildDashboardMeta(
  query: DashboardFilterQueryDto,
  range: ResolvedDateRange,
  now = new Date(),
): DashboardMeta {
  return {
    timezone: 'Asia/Jakarta',
    generatedAt: now.toISOString(),
    startDate: range.startIso,
    endDate: range.endIso,
    appliedFilters: {
      teamUuid: query.teamUuid ?? null,
      technicianUuid: query.technicianUuid ?? null,
      priority: query.priority ?? null,
      status: query.status ?? null,
    },
  };
}

export function applyWorkOrderRoleScope(
  qb: SelectQueryBuilder<WorkOrder>,
  actor: AuthUser,
  alias = 'wo',
): SelectQueryBuilder<WorkOrder> {
  if (actor.role === UserRole.REQUESTER) {
    qb.andWhere(`${alias}.requesterId = :actorId`, { actorId: actor.id });
  } else if (actor.role === UserRole.TECHNICIAN) {
    if (actor.teamId) {
      qb.andWhere(`(${alias}.assigneeId = :actorId OR ${alias}.teamId = :actorTeamId)`, {
        actorId: actor.id,
        actorTeamId: actor.teamId,
      });
    } else {
      qb.andWhere(`${alias}.assigneeId = :actorId`, { actorId: actor.id });
    }
  }
  return qb;
}

export function applyWorkOrderFilters(
  qb: SelectQueryBuilder<WorkOrder>,
  actor: AuthUser,
  query: DashboardFilterQueryDto,
  range: ResolvedDateRange,
  options: { applyDateOnCreatedAt?: boolean; alias?: string } = {},
): SelectQueryBuilder<WorkOrder> {
  const alias = options.alias ?? 'wo';
  applyWorkOrderRoleScope(qb, actor, alias);

  if (options.applyDateOnCreatedAt !== false) {
    if (range.start) {
      qb.andWhere(`${alias}.createdAt >= :filterStart`, { filterStart: range.start });
    }
    if (range.end) {
      qb.andWhere(`${alias}.createdAt <= :filterEnd`, { filterEnd: range.end });
    }
  }

  if (query.priority) {
    qb.andWhere(`${alias}.priority = :filterPriority`, {
      filterPriority: query.priority,
    });
  }
  if (query.status) {
    qb.andWhere(`${alias}.status = :filterStatus`, {
      filterStatus: query.status,
    });
  }
  if (query.teamUuid) {
    qb.leftJoin(`${alias}.team`, 'filterTeam').andWhere(
      'filterTeam.uuid = :filterTeamUuid',
      { filterTeamUuid: query.teamUuid },
    );
  }
  if (query.technicianUuid) {
    qb.leftJoin(`${alias}.assignee`, 'filterAssignee').andWhere(
      'filterAssignee.uuid = :filterTechnicianUuid',
      { filterTechnicianUuid: query.technicianUuid },
    );
  }
  if (query.categoryUuid) {
    qb.leftJoin(`${alias}.category`, 'filterCategory').andWhere(
      'filterCategory.uuid = :filterCategoryUuid',
      { filterCategoryUuid: query.categoryUuid },
    );
  }
  if (query.assetUuid) {
    qb.leftJoin(`${alias}.asset`, 'filterAsset').andWhere(
      'filterAsset.uuid = :filterAssetUuid',
      { filterAssetUuid: query.assetUuid },
    );
  }
  if (query.search?.trim()) {
    qb.andWhere(
      `(${alias}.workOrderNumber ILIKE :filterSearch OR ${alias}.subject ILIKE :filterSearch)`,
      { filterSearch: `%${query.search.trim()}%` },
    );
  }

  return qb;
}

export function classifyAgingBucket(ageDays: number): AgingBucketKey {
  if (ageDays < 2) return '0-1d';
  if (ageDays < 4) return '2-3d';
  if (ageDays < 8) return '4-7d';
  if (ageDays < 15) return '8-14d';
  return '>14d';
}
