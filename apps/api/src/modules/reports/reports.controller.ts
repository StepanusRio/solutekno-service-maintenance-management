import { Controller, Get, Query, Res } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { AuthUser } from '@ssm/shared-types';
import type { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ACCESS_TOKEN_COOKIE } from '../auth/auth.constants';
import { WorkOrderReportQueryDto } from '../dashboard/dashboard-query.dto';
import { ReportsService } from './reports.service';

@ApiTags('reports')
@ApiBearerAuth()
@ApiCookieAuth(ACCESS_TOKEN_COOKIE)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('work-orders')
  @ApiOperation({ summary: 'Get paginated, filtered work order report' })
  getWorkOrderReport(
    @CurrentUser() actor: AuthUser,
    @Query() query: WorkOrderReportQueryDto,
  ) {
    return this.reportsService.getWorkOrderReport(actor, query);
  }

  @Get('work-orders/export')
  @ApiOperation({ summary: 'Export all filtered work orders as CSV' })
  @ApiQuery({ name: 'format', required: false, enum: ['csv'] })
  exportWorkOrders(
    @CurrentUser() actor: AuthUser,
    @Query() query: WorkOrderReportQueryDto,
    @Res() res: Response,
  ) {
    return this.reportsService.streamWorkOrderCsv(
      actor,
      query,
      query.format ?? 'csv',
      res,
    );
  }
}
