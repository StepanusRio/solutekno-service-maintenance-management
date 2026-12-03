import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AuthUser,
  WorkOrderReportResponse,
  WorkOrderReportRow,
} from '@ssm/shared-types';
import type { Response } from 'express';
import { Repository } from 'typeorm';
import { WorkOrder } from '../work-orders/entities/work-order.entity';
import { isWorkOrderOverdue } from '../work-orders/work-order-workflow';
import { WorkOrderReportQueryDto } from '../dashboard/dashboard-query.dto';
import {
  applyWorkOrderFilters,
  buildDashboardMeta,
  resolveDateRange,
} from '../dashboard/dashboard-scope.helper';

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

export function sanitizeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (FORMULA_PREFIX_REGEX.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(WorkOrder)
    private readonly workOrderRepository: Repository<WorkOrder>,
  ) {}

  async getWorkOrderReport(
    actor: AuthUser,
    query: WorkOrderReportQueryDto = {},
  ): Promise<WorkOrderReportResponse> {
    const now = new Date();
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const range = resolveDateRange(query);

    const qb = this.createReportQb(actor, query, range);
    this.applyReportSort(qb, query);

    const [entities, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      meta: buildDashboardMeta(query, range, now),
      report: {
        data: entities.map((wo) => this.mapRow(wo, now)),
        meta: {
          page,
          limit,
          total,
          totalPages: total > 0 ? Math.ceil(total / limit) : 0,
        },
      },
    };
  }

  async streamWorkOrderCsv(
    actor: AuthUser,
    query: WorkOrderReportQueryDto,
    format: string,
    res: Response,
  ): Promise<void> {
    if (format !== 'csv') {
      throw new BadRequestException('Unsupported export format. Use format=csv.');
    }

    const now = new Date();
    const range = resolveDateRange(query);
    const startPart = (query.startDate ?? query.dateFrom ?? 'all').replace(/[^0-9a-zA-Z_-]/g, '');
    const endPart = (query.endDate ?? query.dateTo ?? 'now').replace(/[^0-9a-zA-Z_-]/g, '');
    const filename = `work-orders-${startPart}-to-${endPart}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Report-Timezone', 'Asia/Jakarta');
    res.setHeader('X-Report-Generated-At', now.toISOString());

    const headers = [
      'Work Order Number',
      'Subject',
      'Status',
      'Priority',
      'Category',
      'Requester',
      'Team',
      'Assigned Technician',
      'Asset Code',
      'Asset Name',
      'Overdue',
      'Created At (UTC)',
      'Due Date (UTC)',
      'Resolved At (UTC)',
      'Closed At (UTC)',
    ];
    res.write(`\uFEFF${headers.map(sanitizeCsvCell).join(',')}\r\n`);

    const batchSize = 500;
    let offset = 0;

    while (true) {
      const qb = this.createReportQb(actor, query, range);
      this.applyReportSort(qb, query);

      const batch = await qb.skip(offset).take(batchSize).getMany();
      if (batch.length === 0) break;

      for (const wo of batch) {
        const row = this.mapRow(wo, now);
        const cells = [
          row.workOrderNumber,
          row.subject,
          row.status,
          row.priority,
          row.categoryName,
          row.requesterName,
          row.teamName ?? '',
          row.assigneeName ?? '',
          row.assetCode ?? '',
          row.assetName ?? '',
          row.isOverdue ? 'YES' : 'NO',
          row.createdAt,
          row.dueDate ?? '',
          row.resolvedAt ?? '',
          row.closedAt ?? '',
        ];
        res.write(`${cells.map(sanitizeCsvCell).join(',')}\r\n`);
      }

      if (batch.length < batchSize) break;
      offset += batchSize;
    }

    res.end();
  }

  private createReportQb(
    actor: AuthUser,
    query: WorkOrderReportQueryDto,
    range: ReturnType<typeof resolveDateRange>,
  ) {
    return applyWorkOrderFilters(
      this.workOrderRepository.createQueryBuilder('wo'),
      actor,
      query,
      range,
    )
      .leftJoinAndSelect('wo.requester', 'requester')
      .leftJoinAndSelect('wo.assignee', 'assignee')
      .leftJoinAndSelect('wo.team', 'team')
      .leftJoinAndSelect('wo.category', 'category')
      .leftJoinAndSelect('wo.asset', 'asset');
  }

  private applyReportSort(
    qb: ReturnType<ReportsService['createReportQb']>,
    query: WorkOrderReportQueryDto,
  ) {
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'DESC';
    const columnMap: Record<NonNullable<WorkOrderReportQueryDto['sortBy']>, string> = {
      createdAt: 'wo.createdAt',
      dueDate: 'wo.dueDate',
      resolvedAt: 'wo.resolvedAt',
      priority: 'wo.priority',
      status: 'wo.status',
      workOrderNumber: 'wo.workOrderNumber',
    };
    qb.orderBy(columnMap[sortBy], sortOrder).addOrderBy('wo.id', 'DESC');
  }

  private mapRow(wo: WorkOrder, now: Date): WorkOrderReportRow {
    return {
      uuid: wo.uuid,
      workOrderNumber: wo.workOrderNumber,
      subject: wo.subject,
      status: wo.status,
      priority: wo.priority,
      categoryName: wo.category?.name ?? 'Uncategorised',
      requesterName: wo.requester.name,
      teamName: wo.team ? wo.team.name : null,
      assigneeName: wo.assignee ? wo.assignee.name : null,
      assetCode: wo.asset ? wo.asset.assetCode : null,
      assetName: wo.asset ? wo.asset.name : null,
      isOverdue: isWorkOrderOverdue(wo.status, wo.dueDate, now),
      createdAt: wo.createdAt.toISOString(),
      dueDate: wo.dueDate ? wo.dueDate.toISOString() : null,
      resolvedAt: wo.resolvedAt ? wo.resolvedAt.toISOString() : null,
      closedAt: wo.closedAt ? wo.closedAt.toISOString() : null,
    };
  }
}
