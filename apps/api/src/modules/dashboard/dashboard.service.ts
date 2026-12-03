import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ActivityType,
  AgingBucketKey,
  AssetAnalyticsResponse,
  AssetCondition,
  AuthUser,
  BacklogMonitoringResponse,
  DashboardSummary,
  DistributionBucket,
  PerformanceReportResponse,
  PerformanceRow,
  WorkOrderDistributionResponse,
  WorkOrderPriority,
  WorkOrderStatus,
  WorkOrderSummary,
  WorkOrderTrendsResponse,
} from '@ssm/shared-types';
import { Repository } from 'typeorm';
import { Asset } from '../assets/entities/asset.entity';
import { WorkOrder } from '../work-orders/entities/work-order.entity';
import {
  isWorkOrderOverdue,
  TERMINAL_STATUSES,
} from '../work-orders/work-order-workflow';
import {
  BacklogQueryDto,
  DashboardFilterQueryDto,
} from './dashboard-query.dto';
import {
  ACTIVE_BACKLOG_STATUSES,
  applyWorkOrderFilters,
  buildDashboardMeta,
  classifyAgingBucket,
  resolveDateRange,
} from './dashboard-scope.helper';

const AGING_BUCKET_LABELS: Record<AgingBucketKey, string> = {
  '0-1d': '0–1 days',
  '2-3d': '2–3 days',
  '4-7d': '4–7 days',
  '8-14d': '8–14 days',
  '>14d': '>14 days',
};

const AGING_BUCKET_KEYS: readonly AgingBucketKey[] = [
  '0-1d',
  '2-3d',
  '4-7d',
  '8-14d',
  '>14d',
];

const FIRST_OPEN_SUBQUERY = `(
  SELECT work_order_id, MIN(created_at) AS first_open_at
  FROM work_order_activities
  WHERE activity_type = '${ActivityType.CREATED}'
    AND new_value = '${WorkOrderStatus.OPEN}'
  GROUP BY work_order_id
)`;

const FIRST_IN_PROGRESS_SUBQUERY = `(
  SELECT work_order_id, MIN(created_at) AS first_in_progress_at
  FROM work_order_activities
  WHERE activity_type = '${ActivityType.STATUS_CHANGED}'
    AND new_value = '${WorkOrderStatus.IN_PROGRESS}'
  GROUP BY work_order_id
)`;

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(WorkOrder)
    private readonly workOrderRepository: Repository<WorkOrder>,
    @InjectRepository(Asset)
    private readonly assetRepository: Repository<Asset>,
  ) {}

  async getSummary(
    actor: AuthUser,
    query: DashboardFilterQueryDto = {},
  ): Promise<DashboardSummary> {
    const now = new Date();
    const range = resolveDateRange(query);
    const baseQb = applyWorkOrderFilters(
      this.workOrderRepository.createQueryBuilder('wo'),
      actor,
      query,
      range,
    );

    const [
      statusRows,
      priorityRows,
      categoryRows,
      overdueRow,
      responseRow,
      durationRow,
      assetRows,
      recentEntities,
    ] = await Promise.all([
      baseQb
        .clone()
        .select('wo.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('wo.status')
        .getRawMany<{ status: WorkOrderStatus; count: string }>(),
      baseQb
        .clone()
        .select('wo.priority', 'priority')
        .addSelect('COUNT(*)', 'count')
        .groupBy('wo.priority')
        .getRawMany<{ priority: WorkOrderPriority; count: string }>(),
      baseQb
        .clone()
        .leftJoin('wo.category', 'category')
        .select('category.uuid', 'uuid')
        .addSelect('category.name', 'name')
        .addSelect('COUNT(*)', 'count')
        .groupBy('category.uuid')
        .addGroupBy('category.name')
        .orderBy('COUNT(*)', 'DESC')
        .getRawMany<{ uuid: string | null; name: string | null; count: string }>(),
      baseQb
        .clone()
        .select('COUNT(*)', 'count')
        .andWhere('wo.dueDate IS NOT NULL AND wo.dueDate < :now', { now })
        .andWhere('wo.status NOT IN (:...terminalStatuses)', {
          terminalStatuses: Array.from(TERMINAL_STATUSES),
        })
        .getRawOne<{ count: string }>(),
      baseQb
        .clone()
        .leftJoin(
          FIRST_OPEN_SUBQUERY,
          'first_open',
          'first_open.work_order_id = wo.id',
        )
        .innerJoin(
          FIRST_IN_PROGRESS_SUBQUERY,
          'first_prog',
          'first_prog.work_order_id = wo.id',
        )
        .select('COUNT(*)', 'sampleCount')
        .addSelect(
          'AVG(EXTRACT(EPOCH FROM (first_prog.first_in_progress_at - COALESCE(first_open.first_open_at, wo.created_at))) / 60.0)',
          'avgMinutes',
        )
        .andWhere('wo.status != :cancelledStatus', {
          cancelledStatus: WorkOrderStatus.CANCELLED,
        })
        .andWhere(
          'first_prog.first_in_progress_at >= COALESCE(first_open.first_open_at, wo.created_at)',
        )
        .getRawOne<{ sampleCount: string; avgMinutes: string | null }>(),
      baseQb
        .clone()
        .innerJoin(
          FIRST_IN_PROGRESS_SUBQUERY,
          'first_prog',
          'first_prog.work_order_id = wo.id',
        )
        .select('COUNT(*)', 'sampleCount')
        .addSelect(
          'AVG(EXTRACT(EPOCH FROM (wo.resolved_at - first_prog.first_in_progress_at)) / 60.0)',
          'avgMinutes',
        )
        .andWhere('wo.resolvedAt IS NOT NULL')
        .andWhere('wo.status != :cancelledStatus', {
          cancelledStatus: WorkOrderStatus.CANCELLED,
        })
        .andWhere('wo.resolvedAt >= first_prog.first_in_progress_at')
        .getRawOne<{ sampleCount: string; avgMinutes: string | null }>(),
      this.assetRepository
        .createQueryBuilder('asset')
        .select('asset.condition', 'condition')
        .addSelect('COUNT(*)', 'count')
        .groupBy('asset.condition')
        .getRawMany<{ condition: AssetCondition; count: string }>(),
      applyWorkOrderFilters(
        this.workOrderRepository.createQueryBuilder('wo'),
        actor,
        query,
        range,
      )
        .leftJoinAndSelect('wo.requester', 'requester')
        .leftJoinAndSelect('wo.assignee', 'assignee')
        .leftJoinAndSelect('wo.team', 'team')
        .leftJoinAndSelect('wo.category', 'category')
        .leftJoinAndSelect('wo.asset', 'asset')
        .orderBy('wo.updatedAt', 'DESC')
        .take(5)
        .getMany(),
    ]);

    const statusCountMap = new Map<WorkOrderStatus, number>();
    for (const row of statusRows) {
      statusCountMap.set(row.status, Number.parseInt(row.count, 10));
    }

    const priorityCountMap = new Map<WorkOrderPriority, number>();
    for (const row of priorityRows) {
      priorityCountMap.set(row.priority, Number.parseInt(row.count, 10));
    }

    const assetCountMap = new Map<AssetCondition, number>();
    for (const row of assetRows) {
      assetCountMap.set(row.condition, Number.parseInt(row.count, 10));
    }

    const total = Array.from(statusCountMap.values()).reduce((a, b) => a + b, 0);
    const open = statusCountMap.get(WorkOrderStatus.OPEN) ?? 0;
    const assigned = statusCountMap.get(WorkOrderStatus.ASSIGNED) ?? 0;
    const inProgress = statusCountMap.get(WorkOrderStatus.IN_PROGRESS) ?? 0;
    const onHold = statusCountMap.get(WorkOrderStatus.ON_HOLD) ?? 0;
    const resolved = statusCountMap.get(WorkOrderStatus.RESOLVED) ?? 0;
    const closed = statusCountMap.get(WorkOrderStatus.CLOSED) ?? 0;
    const cancelled = statusCountMap.get(WorkOrderStatus.CANCELLED) ?? 0;
    const activeBacklog = open + assigned + inProgress + onHold;
    const completionNumerator = resolved + closed;
    const completionRate =
      total > 0 ? Number(((completionNumerator / total) * 100).toFixed(1)) : null;
    const cancelledRate =
      total > 0 ? Number(((cancelled / total) * 100).toFixed(1)) : null;

    const responseSampleCount = Number.parseInt(responseRow?.sampleCount ?? '0', 10);
    const avgResponseMinutes =
      responseSampleCount > 0 &&
      responseRow?.avgMinutes !== null &&
      responseRow?.avgMinutes !== undefined
        ? Number(Number.parseFloat(responseRow.avgMinutes).toFixed(1))
        : null;

    const sampleCount = Number.parseInt(durationRow?.sampleCount ?? '0', 10);
    const avgMinutes =
      sampleCount > 0 && durationRow?.avgMinutes !== null && durationRow?.avgMinutes !== undefined
        ? Number(Number.parseFloat(durationRow.avgMinutes).toFixed(1))
        : null;

    return {
      meta: buildDashboardMeta(query, range, now),
      kpis: {
        total,
        open,
        activeBacklog,
        inProgress,
        overdue: Number.parseInt(overdueRow?.count ?? '0', 10),
        resolved,
        closed,
        cancelled,
        completionRate: {
          rate: completionRate,
          numerator: completionNumerator,
          denominator: total,
          cohortLabel:
            'Current RESOLVED + CLOSED share of work orders created in selected period',
        },
        cancelledRate: {
          rate: cancelledRate,
          numerator: cancelled,
          denominator: total,
          cohortLabel:
            'Overall cohort cancellation rate: CANCELLED / total work orders created in selected period * 100',
        },
        averageResponseTime: {
          minutes: avgResponseMinutes,
          sampleCount: responseSampleCount,
          definition:
            'Elapsed minutes from earliest CREATED (OPEN) activity (fallback: work_orders.created_at) to earliest STATUS_CHANGED (IN_PROGRESS)',
        },
        averageResolutionTime: {
          minutes: avgMinutes,
          sampleCount,
          definition:
            'Elapsed minutes from first IN_PROGRESS transition to RESOLVED (includes ON_HOLD)',
        },
      },
      byStatus: Object.values(WorkOrderStatus).map((status) => ({
        key: status,
        label: status.replace(/_/g, ' '),
        count: statusCountMap.get(status) ?? 0,
      })),
      byPriority: Object.values(WorkOrderPriority).map((priority) => ({
        key: priority,
        label: priority,
        count: priorityCountMap.get(priority) ?? 0,
      })),
      byCategory: categoryRows.map((row) => ({
        uuid: row.uuid ?? 'uncategorised',
        name: row.name ?? 'Uncategorised',
        count: Number.parseInt(row.count, 10),
      })),
      assetConditions: Object.values(AssetCondition).map((condition) => ({
        key: condition,
        label: condition.replace(/_/g, ' '),
        count: assetCountMap.get(condition) ?? 0,
      })),
      recentWorkOrders: recentEntities.map((wo) => this.mapWorkOrderSummary(wo, now)),
    };
  }

  async getWorkOrderDistribution(
    actor: AuthUser,
    query: DashboardFilterQueryDto = {},
  ): Promise<WorkOrderDistributionResponse> {
    const now = new Date();
    const range = resolveDateRange(query);
    const baseQb = applyWorkOrderFilters(
      this.workOrderRepository.createQueryBuilder('wo'),
      actor,
      query,
      range,
    );

    const [statusRows, priorityRows, categoryRows] = await Promise.all([
      baseQb
        .clone()
        .select('wo.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('wo.status')
        .getRawMany<{ status: WorkOrderStatus | null; count: string }>(),
      baseQb
        .clone()
        .select('wo.priority', 'priority')
        .addSelect('COUNT(*)', 'count')
        .groupBy('wo.priority')
        .getRawMany<{ priority: WorkOrderPriority | null; count: string }>(),
      baseQb
        .clone()
        .leftJoin('wo.category', 'category')
        .select('category.uuid', 'uuid')
        .addSelect('category.name', 'name')
        .addSelect('COUNT(*)', 'count')
        .groupBy('category.uuid')
        .addGroupBy('category.name')
        .orderBy('COUNT(*)', 'DESC')
        .getRawMany<{ uuid: string | null; name: string | null; count: string }>(),
    ]);

    const statusMap = new Map<string, number>();
    let total = 0;
    for (const row of statusRows) {
      const count = Number.parseInt(row.count, 10);
      const key = row.status ?? 'UNKNOWN';
      statusMap.set(key, (statusMap.get(key) ?? 0) + count);
      total += count;
    }

    const priorityMap = new Map<string, number>();
    for (const row of priorityRows) {
      const count = Number.parseInt(row.count, 10);
      const key = row.priority ?? 'UNKNOWN';
      priorityMap.set(key, (priorityMap.get(key) ?? 0) + count);
    }

    const pct = (count: number) =>
      total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0;

    const byStatus: DistributionBucket<WorkOrderStatus | 'UNKNOWN'>[] = Object.values(
      WorkOrderStatus,
    ).map((status) => {
      const count = statusMap.get(status) ?? 0;
      return {
        key: status,
        label: status.replace(/_/g, ' '),
        count,
        percentage: pct(count),
      };
    });
    const unknownStatusCount = statusMap.get('UNKNOWN') ?? 0;
    if (unknownStatusCount > 0) {
      byStatus.push({
        key: 'UNKNOWN',
        label: 'Unknown',
        count: unknownStatusCount,
        percentage: pct(unknownStatusCount),
      });
    }

    const byPriority: DistributionBucket<WorkOrderPriority | 'UNKNOWN'>[] = Object.values(
      WorkOrderPriority,
    ).map((priority) => {
      const count = priorityMap.get(priority) ?? 0;
      return {
        key: priority,
        label: priority,
        count,
        percentage: pct(count),
      };
    });
    const unknownPriorityCount = priorityMap.get('UNKNOWN') ?? 0;
    if (unknownPriorityCount > 0) {
      byPriority.push({
        key: 'UNKNOWN',
        label: 'Unknown',
        count: unknownPriorityCount,
        percentage: pct(unknownPriorityCount),
      });
    }

    return {
      meta: buildDashboardMeta(query, range, now),
      total,
      byStatus,
      byPriority,
      byCategory: categoryRows.map((row) => {
        const count = Number.parseInt(row.count, 10);
        return {
          uuid: row.uuid,
          name: row.name ?? 'Uncategorised',
          count,
          percentage: pct(count),
        };
      }),
    };
  }

  async getWorkOrderTrends(
    actor: AuthUser,
    query: DashboardFilterQueryDto = {},
  ): Promise<WorkOrderTrendsResponse> {
    const now = new Date();
    const range = resolveDateRange(query);

    const effectiveStart =
      range.start ?? new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
    const effectiveEnd = range.end ?? now;
    const spanDays = Math.max(
      1,
      Math.ceil(
        (effectiveEnd.getTime() - effectiveStart.getTime()) / (24 * 60 * 60 * 1000),
      ),
    );

    const interval: 'day' | 'week' | 'month' =
      spanDays > 120 ? 'month' : spanDays > 31 ? 'week' : 'day';
    const pgFormat = interval === 'month' ? 'YYYY-MM' : 'YYYY-MM-DD';

    const createdQb = applyWorkOrderFilters(
      this.workOrderRepository.createQueryBuilder('wo'),
      actor,
      query,
      {
        start: effectiveStart,
        end: effectiveEnd,
        startIso: effectiveStart.toISOString(),
        endIso: effectiveEnd.toISOString(),
      },
      { applyDateOnCreatedAt: true },
    );

    const resolvedQb = applyWorkOrderFilters(
      this.workOrderRepository.createQueryBuilder('wo'),
      actor,
      query,
      range,
      { applyDateOnCreatedAt: false },
    )
      .andWhere('wo.resolvedAt IS NOT NULL')
      .andWhere('wo.resolvedAt >= :resStart AND wo.resolvedAt <= :resEnd', {
        resStart: effectiveStart,
        resEnd: effectiveEnd,
      });

    const [createdRows, resolvedRows] = await Promise.all([
      createdQb
        .select(
          `TO_CHAR(DATE_TRUNC('${interval}', wo.createdAt AT TIME ZONE 'Asia/Jakarta'), '${pgFormat}')`,
          'bucket',
        )
        .addSelect('COUNT(*)', 'count')
        .groupBy('bucket')
        .orderBy('bucket', 'ASC')
        .getRawMany<{ bucket: string; count: string }>(),
      resolvedQb
        .select(
          `TO_CHAR(DATE_TRUNC('${interval}', wo.resolvedAt AT TIME ZONE 'Asia/Jakarta'), '${pgFormat}')`,
          'bucket',
        )
        .addSelect('COUNT(*)', 'count')
        .groupBy('bucket')
        .orderBy('bucket', 'ASC')
        .getRawMany<{ bucket: string; count: string }>(),
    ]);

    const pointMap = new Map<string, { createdCount: number; resolvedCount: number }>();
    for (const row of createdRows) {
      const existing = pointMap.get(row.bucket) ?? {
        createdCount: 0,
        resolvedCount: 0,
      };
      existing.createdCount = Number.parseInt(row.count, 10);
      pointMap.set(row.bucket, existing);
    }
    for (const row of resolvedRows) {
      const existing = pointMap.get(row.bucket) ?? {
        createdCount: 0,
        resolvedCount: 0,
      };
      existing.resolvedCount = Number.parseInt(row.count, 10);
      pointMap.set(row.bucket, existing);
    }

    const points = Array.from(pointMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([bucket, counts]) => ({
        bucket,
        createdCount: counts.createdCount,
        resolvedCount: counts.resolvedCount,
      }));

    return {
      meta: buildDashboardMeta(query, range, now),
      interval,
      points,
    };
  }

  async getBacklogMonitoring(
    actor: AuthUser,
    query: BacklogQueryDto = {},
  ): Promise<BacklogMonitoringResponse> {
    const asOf = new Date();
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const range = resolveDateRange(query);

    if (query.status && !ACTIVE_BACKLOG_STATUSES.includes(query.status)) {
      return {
        asOf: asOf.toISOString(),
        timezone: 'Asia/Jakarta',
        summary: {
          totalActiveBacklog: 0,
          overdueCount: 0,
          byAgingBucket: AGING_BUCKET_KEYS.map((bucket) => ({
            bucket,
            label: AGING_BUCKET_LABELS[bucket],
            count: 0,
          })),
        },
        items: {
          data: [],
          meta: { page, limit, total: 0, totalPages: 0 },
        },
      };
    }

    const summaryBaseQb = applyWorkOrderFilters(
      this.workOrderRepository.createQueryBuilder('wo'),
      actor,
      query,
      range,
    ).andWhere('wo.status IN (:...activeStatuses)', {
      activeStatuses: ACTIVE_BACKLOG_STATUSES,
    });

    const ageDaysSql = `EXTRACT(EPOCH FROM (:asOf - wo.createdAt)) / 86400.0`;
    const agingCaseSql = `CASE
      WHEN ${ageDaysSql} < 2 THEN '0-1d'
      WHEN ${ageDaysSql} < 4 THEN '2-3d'
      WHEN ${ageDaysSql} < 8 THEN '4-7d'
      WHEN ${ageDaysSql} < 15 THEN '8-14d'
      ELSE '>14d'
    END`;

    const [agingRows, overdueRow] = await Promise.all([
      summaryBaseQb
        .clone()
        .select(agingCaseSql, 'bucket')
        .addSelect('COUNT(*)', 'count')
        .setParameter('asOf', asOf)
        .groupBy('bucket')
        .getRawMany<{ bucket: AgingBucketKey; count: string }>(),
      summaryBaseQb
        .clone()
        .select('COUNT(*)', 'count')
        .andWhere('wo.dueDate IS NOT NULL AND wo.dueDate < :asOf', { asOf })
        .getRawOne<{ count: string }>(),
    ]);

    const agingMap = new Map<AgingBucketKey, number>();
    let totalActiveBacklog = 0;
    for (const row of agingRows) {
      const count = Number.parseInt(row.count, 10);
      agingMap.set(row.bucket, count);
      totalActiveBacklog += count;
    }

    const listQb = applyWorkOrderFilters(
      this.workOrderRepository.createQueryBuilder('wo'),
      actor,
      query,
      range,
    )
      .leftJoinAndSelect('wo.team', 'team')
      .leftJoinAndSelect('wo.assignee', 'assignee')
      .andWhere('wo.status IN (:...activeStatuses)', {
        activeStatuses: ACTIVE_BACKLOG_STATUSES,
      })
      .setParameter('asOf', asOf);

    if (query.agingBucket) {
      listQb.andWhere(`${agingCaseSql} = :agingBucket`, {
        agingBucket: query.agingBucket,
      });
    }

    const sortBy = query.sortBy ?? 'overdue';
    const sortOrder = query.sortOrder ?? 'ASC';

    const priorityRankSql = `CASE wo.priority WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 ELSE 4 END`;
    const overdueRankSql = `CASE WHEN wo.dueDate IS NOT NULL AND wo.dueDate < :asOf THEN 0 ELSE 1 END`;

    if (sortBy === 'priority') {
      listQb.addSelect(priorityRankSql, 'priority_rank').orderBy('priority_rank', sortOrder);
    } else if (sortBy === 'createdAt') {
      listQb.orderBy('wo.createdAt', sortOrder);
    } else if (sortBy === 'dueDate') {
      listQb.orderBy('wo.dueDate', sortOrder, 'NULLS LAST');
    } else {
      listQb
        .addSelect(overdueRankSql, 'overdue_rank')
        .addSelect(priorityRankSql, 'priority_rank')
        .orderBy('overdue_rank', 'ASC')
        .addOrderBy('wo.dueDate', 'ASC', 'NULLS LAST')
        .addOrderBy('priority_rank', 'ASC')
        .addOrderBy('wo.createdAt', 'ASC');
    }

    const [entities, filteredTotal] = await listQb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const items = entities.map((wo) => {
      const ageDays = Math.max(
        0,
        Number(((asOf.getTime() - wo.createdAt.getTime()) / 86400000).toFixed(1)),
      );
      const isOverdue = Boolean(wo.dueDate && wo.dueDate.getTime() < asOf.getTime());
      const overdueHours =
        isOverdue && wo.dueDate
          ? Number(((asOf.getTime() - wo.dueDate.getTime()) / 3600000).toFixed(1))
          : null;

      return {
        uuid: wo.uuid,
        workOrderNumber: wo.workOrderNumber,
        subject: wo.subject,
        status: wo.status,
        priority: wo.priority,
        teamName: wo.team ? wo.team.name : null,
        assigneeName: wo.assignee ? wo.assignee.name : null,
        createdAt: wo.createdAt.toISOString(),
        dueDate: wo.dueDate ? wo.dueDate.toISOString() : null,
        ageDays,
        agingBucket: classifyAgingBucket(ageDays),
        isOverdue,
        overdueHours,
      };
    });

    return {
      asOf: asOf.toISOString(),
      timezone: 'Asia/Jakarta',
      summary: {
        totalActiveBacklog,
        overdueCount: Number.parseInt(overdueRow?.count ?? '0', 10),
        byAgingBucket: AGING_BUCKET_KEYS.map((bucket) => ({
          bucket,
          label: AGING_BUCKET_LABELS[bucket],
          count: agingMap.get(bucket) ?? 0,
        })),
      },
      items: {
        data: items,
        meta: {
          page,
          limit,
          total: filteredTotal,
          totalPages: filteredTotal > 0 ? Math.ceil(filteredTotal / limit) : 0,
        },
      },
    };
  }

  async getTeamPerformance(
    actor: AuthUser,
    query: DashboardFilterQueryDto = {},
  ): Promise<PerformanceReportResponse> {
    return this.getPerformanceReport(actor, query, 'team');
  }

  async getTechnicianPerformance(
    actor: AuthUser,
    query: DashboardFilterQueryDto = {},
  ): Promise<PerformanceReportResponse> {
    return this.getPerformanceReport(actor, query, 'technician');
  }

  async getAssetAnalytics(
    actor: AuthUser,
    query: DashboardFilterQueryDto = {},
  ): Promise<AssetAnalyticsResponse> {
    const now = new Date();
    const range = resolveDateRange(query);

    const assetConditionRows = await this.assetRepository
      .createQueryBuilder('asset')
      .select('asset.condition', 'condition')
      .addSelect('COUNT(*)', 'count')
      .groupBy('asset.condition')
      .getRawMany<{ condition: AssetCondition; count: string }>();

    const conditionMap = new Map<AssetCondition, number>();
    let totalAssets = 0;
    for (const row of assetConditionRows) {
      const count = Number.parseInt(row.count, 10);
      conditionMap.set(row.condition, count);
      totalAssets += count;
    }

    const byCondition: DistributionBucket<AssetCondition>[] = Object.values(
      AssetCondition,
    ).map((condition) => {
      const count = conditionMap.get(condition) ?? 0;
      return {
        key: condition,
        label: condition.replace(/_/g, ' '),
        count,
        percentage:
          totalAssets > 0 ? Number(((count / totalAssets) * 100).toFixed(1)) : 0,
      };
    });

    const topAssetQb = applyWorkOrderFilters(
      this.workOrderRepository.createQueryBuilder('wo'),
      actor,
      query,
      range,
    )
      .innerJoin('wo.asset', 'asset')
      .leftJoin('asset.category', 'assetCategory')
      .select('asset.uuid', 'uuid')
      .addSelect('asset.assetCode', 'assetCode')
      .addSelect('asset.name', 'name')
      .addSelect('asset.condition', 'condition')
      .addSelect('asset.location', 'location')
      .addSelect('assetCategory.name', 'categoryName')
      .addSelect('COUNT(wo.id)', 'workOrderCount')
      .addSelect(
        `COUNT(CASE WHEN wo.status IN (:...activeStatuses) THEN 1 END)`,
        'activeWorkOrderCount',
      )
      .addSelect(
        `COUNT(CASE WHEN wo.status IN (:...activeStatuses) AND wo.dueDate IS NOT NULL AND wo.dueDate < :now THEN 1 END)`,
        'overdueWorkOrderCount',
      )
      .setParameters({
        activeStatuses: ACTIVE_BACKLOG_STATUSES,
        now,
      })
      .groupBy('asset.uuid')
      .addGroupBy('asset.assetCode')
      .addGroupBy('asset.name')
      .addGroupBy('asset.condition')
      .addGroupBy('asset.location')
      .addGroupBy('assetCategory.name')
      .orderBy('COUNT(wo.id)', 'DESC')
      .limit(10);

    const topRows = await topAssetQb.getRawMany<{
      uuid: string;
      assetCode: string;
      name: string;
      condition: AssetCondition;
      location: string;
      categoryName: string | null;
      workOrderCount: string;
      activeWorkOrderCount: string;
      overdueWorkOrderCount: string;
    }>();

    return {
      timezone: 'Asia/Jakarta',
      generatedAt: now.toISOString(),
      totalAssets,
      byCondition,
      topAssets: topRows.map((row) => ({
        uuid: row.uuid,
        assetCode: row.assetCode,
        name: row.name,
        condition: row.condition,
        location: row.location,
        categoryName: row.categoryName,
        workOrderCount: Number.parseInt(row.workOrderCount, 10),
        activeWorkOrderCount: Number.parseInt(row.activeWorkOrderCount, 10),
        overdueWorkOrderCount: Number.parseInt(row.overdueWorkOrderCount, 10),
      })),
    };
  }

  private async getPerformanceReport(
    actor: AuthUser,
    query: DashboardFilterQueryDto,
    dimension: 'team' | 'technician',
  ): Promise<PerformanceReportResponse> {
    const now = new Date();
    const range = resolveDateRange(query);

    const activeQb = applyWorkOrderFilters(
      this.workOrderRepository.createQueryBuilder('wo'),
      actor,
      query,
      range,
    ).andWhere('wo.status IN (:...activeStatuses)', {
      activeStatuses: ACTIVE_BACKLOG_STATUSES,
    });

    if (dimension === 'team') {
      activeQb
        .leftJoin('wo.team', 'dim')
        .select('dim.uuid', 'uuid')
        .addSelect(`COALESCE(dim.name, 'Unassigned')`, 'name');
    } else {
      activeQb
        .leftJoin('wo.assignee', 'dim')
        .select('dim.uuid', 'uuid')
        .addSelect(`COALESCE(dim.name, 'Unassigned')`, 'name');
    }

    const resolvedQb = applyWorkOrderFilters(
      this.workOrderRepository.createQueryBuilder('wo'),
      actor,
      query,
      range,
    )
      .leftJoin(
        FIRST_IN_PROGRESS_SUBQUERY,
        'first_prog',
        'first_prog.work_order_id = wo.id',
      )
      .andWhere('wo.resolvedAt IS NOT NULL')
      .andWhere('wo.status != :cancelledStatus', {
        cancelledStatus: WorkOrderStatus.CANCELLED,
      });

    if (dimension === 'team') {
      resolvedQb
        .leftJoin(
          'teams',
          'dim',
          'dim.id = COALESCE(wo.resolved_team_id, wo.team_id)',
        )
        .select('dim.uuid', 'uuid')
        .addSelect(`COALESCE(dim.name, 'Unassigned')`, 'name');
    } else {
      resolvedQb
        .leftJoin(
          'users',
          'dim',
          'dim.id = COALESCE(wo.resolved_assignee_id, wo.assignee_id)',
        )
        .select('dim.uuid', 'uuid')
        .addSelect(`COALESCE(dim.name, 'Unassigned')`, 'name');
    }

    const snapshotColumn =
      dimension === 'team' ? 'wo.resolved_team_id' : 'wo.resolved_assignee_id';
    const currentColumn =
      dimension === 'team' ? 'wo.team_id' : 'wo.assignee_id';

    const [activeRows, resolvedRows, fallbackRow] = await Promise.all([
      activeQb
        .addSelect('COUNT(*)', 'activeWorkload')
        .addSelect(
          `COUNT(CASE WHEN wo.dueDate IS NOT NULL AND wo.dueDate < :now THEN 1 END)`,
          'overdueWorkload',
        )
        .setParameter('now', now)
        .groupBy('dim.uuid')
        .addGroupBy('dim.name')
        .getRawMany<{
          uuid: string | null;
          name: string;
          activeWorkload: string;
          overdueWorkload: string;
        }>(),
      resolvedQb
        .addSelect('COUNT(*)', 'resolvedCount')
        .addSelect(
          `COUNT(CASE WHEN first_prog.first_in_progress_at IS NOT NULL AND wo.resolvedAt >= first_prog.first_in_progress_at THEN 1 END)`,
          'resolutionSampleCount',
        )
        .addSelect(
          `AVG(CASE WHEN first_prog.first_in_progress_at IS NOT NULL AND wo.resolvedAt >= first_prog.first_in_progress_at THEN EXTRACT(EPOCH FROM (wo.resolved_at - first_prog.first_in_progress_at)) / 60.0 END)`,
          'avgMinutes',
        )
        .groupBy('dim.uuid')
        .addGroupBy('dim.name')
        .getRawMany<{
          uuid: string | null;
          name: string;
          resolvedCount: string;
          resolutionSampleCount: string;
          avgMinutes: string | null;
        }>(),
      applyWorkOrderFilters(
        this.workOrderRepository.createQueryBuilder('wo'),
        actor,
        query,
        range,
      )
        .select('COUNT(*)', 'count')
        .andWhere('wo.resolvedAt IS NOT NULL')
        .andWhere('wo.status != :cancelledStatus', {
          cancelledStatus: WorkOrderStatus.CANCELLED,
        })
        .andWhere(`${snapshotColumn} IS NULL AND ${currentColumn} IS NOT NULL`)
        .getRawOne<{ count: string }>(),
    ]);

    const merged = new Map<string, PerformanceRow>();
    const ensureRow = (uuid: string | null, name: string): PerformanceRow => {
      const key = uuid ?? 'unassigned';
      const existing = merged.get(key);
      if (existing) return existing;
      const created: PerformanceRow = {
        uuid,
        name,
        activeWorkload: 0,
        overdueWorkload: 0,
        resolvedCount: 0,
        averageResolutionMinutes: null,
        resolutionSampleCount: 0,
      };
      merged.set(key, created);
      return created;
    };

    for (const row of activeRows) {
      const target = ensureRow(row.uuid, row.name);
      target.activeWorkload = Number.parseInt(row.activeWorkload, 10);
      target.overdueWorkload = Number.parseInt(row.overdueWorkload, 10);
    }

    for (const row of resolvedRows) {
      const target = ensureRow(row.uuid, row.name);
      const sampleCount = Number.parseInt(row.resolutionSampleCount, 10);
      target.resolvedCount = Number.parseInt(row.resolvedCount, 10);
      target.resolutionSampleCount = sampleCount;
      target.averageResolutionMinutes =
        sampleCount > 0 && row.avgMinutes !== null
          ? Number(Number.parseFloat(row.avgMinutes).toFixed(1))
          : null;
    }

    const rows = Array.from(merged.values()).sort(
      (a, b) =>
        b.resolvedCount + b.activeWorkload - (a.resolvedCount + a.activeWorkload),
    );

    const legacyFallbackCount = Number.parseInt(fallbackRow?.count ?? '0', 10);

    return {
      meta: buildDashboardMeta(query, range, now),
      attributionMode: 'resolved_snapshot',
      legacyFallbackCount,
      disclaimer:
        legacyFallbackCount > 0
          ? `Active workload uses current assignment. ${legacyFallbackCount} legacy resolved ticket(s) lacked a resolved snapshot and fell back to current assignment; remaining resolved metrics use exact RESOLVED-time snapshots.`
          : 'Active workload uses current assignment; all resolved metrics in this view use exact assignment snapshots captured at RESOLVED transition.',
      rows,
    };
  }

  private mapWorkOrderSummary(wo: WorkOrder, now: Date): WorkOrderSummary {
    return {
      uuid: wo.uuid,
      workOrderNumber: wo.workOrderNumber,
      subject: wo.subject,
      description: wo.description,
      status: wo.status,
      priority: wo.priority,
      isOverdue: isWorkOrderOverdue(wo.status, wo.dueDate, now),
      dueDate: wo.dueDate ? wo.dueDate.toISOString() : null,
      resolutionSummary: wo.resolutionSummary,
      requester: {
        uuid: wo.requester.uuid,
        name: wo.requester.name,
        email: wo.requester.email,
        role: wo.requester.role,
      },
      assignee: wo.assignee
        ? {
            uuid: wo.assignee.uuid,
            name: wo.assignee.name,
            email: wo.assignee.email,
            role: wo.assignee.role,
          }
        : null,
      team: wo.team ? { uuid: wo.team.uuid, name: wo.team.name } : null,
      category: { uuid: wo.category.uuid, name: wo.category.name },
      asset: wo.asset
        ? {
            uuid: wo.asset.uuid,
            assetCode: wo.asset.assetCode,
            name: wo.asset.name,
          }
        : null,
      createdAt: wo.createdAt.toISOString(),
      updatedAt: wo.updatedAt.toISOString(),
      resolvedAt: wo.resolvedAt ? wo.resolvedAt.toISOString() : null,
      closedAt: wo.closedAt ? wo.closedAt.toISOString() : null,
    };
  }
}
