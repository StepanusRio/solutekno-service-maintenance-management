import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiCookieAuth, ApiOperation, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { AuthUser } from '@ssm/shared-types';
import { IsDateString, IsOptional } from 'class-validator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ACCESS_TOKEN_COOKIE } from '../auth/auth.constants';
import { DashboardService } from './dashboard.service';

class DashboardQueryDto {
  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsDateString()
  dateTo?: string;
}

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
    @Query() query: DashboardQueryDto,
  ) {
    return this.dashboardService.getSummary(actor, query);
  }
}
