import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@ssm/shared-types';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { ACCESS_TOKEN_COOKIE } from '../auth/auth.constants';
import { AssetsService } from './assets.service';
import { CreateAssetDto, QueryAssetsDto, UpdateAssetDto } from './dto/asset.dto';

@ApiTags('assets')
@ApiBearerAuth()
@ApiCookieAuth(ACCESS_TOKEN_COOKIE)
@Controller('assets')
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Get()
  @ApiOperation({
    summary: 'List assets with search, condition/category filter, and pagination',
  })
  findAll(@Query() query: QueryAssetsDto) {
    return this.assetsService.findAll(query);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Get asset detail by UUID' })
  findOne(@Param('uuid', ParseUUIDPipe) uuid: string) {
    return this.assetsService.findOneByUuid(uuid);
  }

  @Get(':uuid/work-orders')
  @ApiOperation({ summary: 'List work orders linked to an asset' })
  findWorkOrders(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.assetsService.findWorkOrdersByAssetUuid(uuid, query);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.SERVICE_MANAGER)
  @ApiOperation({ summary: 'Register a new asset (Admin or Service Manager)' })
  create(@Body() dto: CreateAssetDto) {
    return this.assetsService.create(dto);
  }

  @Patch(':uuid')
  @Roles(UserRole.ADMIN, UserRole.SERVICE_MANAGER)
  @ApiOperation({ summary: 'Update an asset (Admin or Service Manager)' })
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: UpdateAssetDto,
  ) {
    return this.assetsService.update(uuid, dto);
  }
}
