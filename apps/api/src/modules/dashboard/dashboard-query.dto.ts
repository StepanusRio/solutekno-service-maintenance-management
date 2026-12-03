import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  AgingBucketKey,
  WorkOrderPriority,
  WorkOrderStatus,
} from '@ssm/shared-types';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class DashboardFilterQueryDto {
  @ApiPropertyOptional({ description: 'Cohort start date (ISO date or date-time)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Cohort end date (ISO date or date-time)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Alias for startDate' })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Alias for endDate' })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  teamUuid?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  technicianUuid?: string;

  @ApiPropertyOptional({ enum: WorkOrderPriority })
  @IsOptional()
  @IsEnum(WorkOrderPriority)
  priority?: WorkOrderPriority;

  @ApiPropertyOptional({ enum: WorkOrderStatus })
  @IsOptional()
  @IsEnum(WorkOrderStatus)
  status?: WorkOrderStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  categoryUuid?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  assetUuid?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;
}

export class BacklogQueryDto extends DashboardFilterQueryDto {
  @ApiPropertyOptional({ enum: ['0-1d', '2-3d', '4-7d', '8-14d', '>14d'] })
  @IsOptional()
  @IsIn(['0-1d', '2-3d', '4-7d', '8-14d', '>14d'])
  agingBucket?: AgingBucketKey;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({ enum: ['overdue', 'priority', 'createdAt', 'dueDate'] })
  @IsOptional()
  @IsIn(['overdue', 'priority', 'createdAt', 'dueDate'])
  sortBy?: 'overdue' | 'priority' | 'createdAt' | 'dueDate' = 'overdue';

  @ApiPropertyOptional({ enum: ['ASC', 'DESC'] })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC' = 'ASC';
}

export class WorkOrderReportQueryDto extends DashboardFilterQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({
    enum: ['createdAt', 'dueDate', 'resolvedAt', 'priority', 'status', 'workOrderNumber'],
  })
  @IsOptional()
  @IsIn(['createdAt', 'dueDate', 'resolvedAt', 'priority', 'status', 'workOrderNumber'])
  sortBy?: 'createdAt' | 'dueDate' | 'resolvedAt' | 'priority' | 'status' | 'workOrderNumber' = 'createdAt';

  @ApiPropertyOptional({ enum: ['ASC', 'DESC'] })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC' = 'DESC';

  @ApiPropertyOptional({ enum: ['csv'], default: 'csv' })
  @IsOptional()
  @IsIn(['csv'])
  format?: 'csv';
}
