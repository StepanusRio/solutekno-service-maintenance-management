import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AssetCondition } from '@ssm/shared-types';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class CreateAssetDto {
  @ApiProperty({ example: 'AST-HVAC-005' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  assetCode!: string;

  @ApiProperty({ example: 'Carrier Chiller Unit B' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  categoryUuid?: string | null;

  @ApiProperty({ example: 'Building B - Rooftop' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  location!: string;

  @ApiPropertyOptional({
    enum: AssetCondition,
    default: AssetCondition.OPERATIONAL,
  })
  @IsOptional()
  @IsEnum(AssetCondition)
  condition?: AssetCondition;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  description?: string | null;
}

export class UpdateAssetDto {
  @ApiPropertyOptional({ example: 'AST-HVAC-005' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  assetCode?: string;

  @ApiPropertyOptional({ example: 'Carrier Chiller Unit B' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  categoryUuid?: string | null;

  @ApiPropertyOptional({ example: 'Building B - Rooftop' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  location?: string;

  @ApiPropertyOptional({ enum: AssetCondition })
  @IsOptional()
  @IsEnum(AssetCondition)
  condition?: AssetCondition;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  description?: string | null;
}

export class QueryAssetsDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: AssetCondition })
  @IsOptional()
  @IsEnum(AssetCondition)
  condition?: AssetCondition;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  categoryUuid?: string;

  @ApiPropertyOptional({
    enum: ['assetCode', 'name', 'createdAt'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['assetCode', 'name', 'createdAt'])
  sortBy: 'assetCode' | 'name' | 'createdAt' = 'createdAt';
}
