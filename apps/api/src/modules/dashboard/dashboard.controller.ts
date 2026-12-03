import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AuthUser } from '@ssm/shared-types';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ACCESS_TOKEN_COOKIE } from '../auth/auth.constants';
import {
  BacklogQueryDto,
  DashboardFilterQueryDto,
} from './dashboard-query.dto';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@ApiCookieAuth(ACCESS_TOKEN_COOKIE)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get role-scoped operational KPI and asset summary' })
  getSummary(
    @CurrentUser() actor: AuthUser,
    @Query() query: DashboardFilterQueryDto,
  ) {
    return this.dashboardService.getSummary(actor, query);
  }

  @Get('work-order-distribution')
  @ApiOperation({ summary: 'Get status, priority, and category distribution' })
  getDistribution(
    @CurrentUser() actor: AuthUser,
    @Query() query: DashboardFilterQueryDto,
  ) {
    return this.dashboardService.getWorkOrderDistribution(actor, query);
  }

  @Get('work-order-trends')
  @ApiOperation({ summary: 'Get created vs resolved work order trends' })
  getTrends(
    @CurrentUser() actor: AuthUser,
    @Query() query: DashboardFilterQueryDto,
  ) {
    return this.dashboardService.getWorkOrderTrends(actor, query);
  }

  @Get('backlog')
  @ApiOperation({ summary: 'Get active backlog, aging buckets, and overdue monitoring' })
  getBacklog(
    @CurrentUser() actor: AuthUser,
    @Query() query: BacklogQueryDto,
  ) {
    return this.dashboardService.getBacklogMonitoring(actor, query);
  }

  @Get('team-performance')
  @ApiOperation({ summary: 'Get team workload and resolution metrics' })
  getTeamPerformance(
    @CurrentUser() actor: AuthUser,
    @Query() query: DashboardFilterQueryDto,
  ) {
    return this.dashboardService.getTeamPerformance(actor, query);
  }

  @Get('technician-performance')
  @ApiOperation({ summary: 'Get technician workload and resolution metrics' })
  getTechnicianPerformance(
    @CurrentUser() actor: AuthUser,
    @Query() query: DashboardFilterQueryDto,
  ) {
    return this.dashboardService.getTechnicianPerformance(actor, query);
  }

  @Get('asset-analytics')
  @ApiOperation({ summary: 'Get asset condition distribution and top assets by WO volume' })
  getAssetAnalytics(
    @CurrentUser() actor: AuthUser,
    @Query() query: DashboardFilterQueryDto,
  ) {
    return this.dashboardService.getAssetAnalytics(actor, query);
  }
}
