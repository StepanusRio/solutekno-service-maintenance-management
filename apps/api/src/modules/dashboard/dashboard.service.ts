import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AssetCondition,
  AuthUser,
  DashboardSummary,
  UserRole,
  WorkOrderPriority,
  WorkOrderStatus,
} from '@ssm/shared-types';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Asset } from '../assets/entities/asset.entity';
import { WorkOrder } from '../work-orders/entities/work-order.entity';
import {
  isWorkOrderOverdue,
  TERMINAL_STATUSES,
} from '../work-orders/work-order-workflow';

export interface DashboardQuery {
  dateFrom?: string;
  dateTo?: string;
}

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
    query: DashboardQuery = {},
  ): Promise<DashboardSummary> {
    const baseQb = this.createScopedWorkOrderQb(actor, query);

    const [
      statusRows,
      priorityRows,
      categoryRows,
      overdueRow,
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
        .getRawMany<{ uuid: string; name: string; count: string }>(),
      baseQb
        .clone()
        .select('COUNT(*)', 'count')
        .andWhere('wo.dueDate IS NOT NULL AND wo.dueDate < :now', {
          now: new Date(),
        })
        .andWhere('wo.status NOT IN (:...terminalStatuses)', {
          terminalStatuses: Array.from(TERMINAL_STATUSES),
        })
        .getRawOne<{ count: string }>(),
      this.assetRepository
        .createQueryBuilder('asset')
        .select('asset.condition', 'condition')
        .addSelect('COUNT(*)', 'count')
        .groupBy('asset.condition')
        .getRawMany<{ condition: AssetCondition; count: string }>(),
      this.createScopedWorkOrderQb(actor, query)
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

    return {
      kpis: {
        total,
        open: statusCountMap.get(WorkOrderStatus.OPEN) ?? 0,
        inProgress: statusCountMap.get(WorkOrderStatus.IN_PROGRESS) ?? 0,
        overdue: Number.parseInt(overdueRow?.count ?? '0', 10),
        resolved: statusCountMap.get(WorkOrderStatus.RESOLVED) ?? 0,
        closed: statusCountMap.get(WorkOrderStatus.CLOSED) ?? 0,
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
        uuid: row.uuid,
        name: row.name,
        count: Number.parseInt(row.count, 10),
      })),
      assetConditions: Object.values(AssetCondition).map((condition) => ({
        key: condition,
        label: condition.replace(/_/g, ' '),
        count: assetCountMap.get(condition) ?? 0,
      })),
      recentWorkOrders: recentEntities.map((wo) => ({
        uuid: wo.uuid,
        workOrderNumber: wo.workOrderNumber,
        subject: wo.subject,
        description: wo.description,
        status: wo.status,
        priority: wo.priority,
        isOverdue: isWorkOrderOverdue(wo.status, wo.dueDate),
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
      })),
    };
  }

  private createScopedWorkOrderQb(
    actor: AuthUser,
    query: DashboardQuery,
  ): SelectQueryBuilder<WorkOrder> {
    const qb = this.workOrderRepository.createQueryBuilder('wo');

    if (actor.role === UserRole.REQUESTER) {
      qb.andWhere('wo.requesterId = :actorId', { actorId: actor.id });
    } else if (actor.role === UserRole.TECHNICIAN) {
      if (actor.teamId) {
        qb.andWhere('(wo.assigneeId = :actorId OR wo.teamId = :teamId)', {
          actorId: actor.id,
          teamId: actor.teamId,
        });
      } else {
        qb.andWhere('wo.assigneeId = :actorId', { actorId: actor.id });
      }
    }

    if (query.dateFrom) {
      qb.andWhere('wo.createdAt >= :dateFrom', {
        dateFrom: new Date(query.dateFrom),
      });
    }
    if (query.dateTo) {
      qb.andWhere('wo.createdAt <= :dateTo', {
        dateTo: new Date(query.dateTo),
      });
    }

    return qb;
  }
}
