import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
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
import { AuthUser, UserRole } from '@ssm/shared-types';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ACCESS_TOKEN_COOKIE } from '../auth/auth.constants';
import {
  AddWorkOrderNoteDto,
  AssignWorkOrderDto,
  CreateWorkOrderDto,
  QueryWorkOrdersDto,
  TransitionWorkOrderDto,
  UpdateWorkOrderDto,
} from './dto/work-order.dto';
import { WorkOrdersService } from './work-orders.service';

@ApiTags('work-orders')
@ApiBearerAuth()
@ApiCookieAuth(ACCESS_TOKEN_COOKIE)
@Controller('work-orders')
export class WorkOrdersController {
  constructor(private readonly workOrdersService: WorkOrdersService) {}

  @Get()
  @ApiOperation({ summary: 'List work orders with filters, search, and pagination' })
  findAll(
    @Query() query: QueryWorkOrdersDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.workOrdersService.findAll(query, actor);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new service request / work order' })
  create(
    @Body() dto: CreateWorkOrderDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.workOrdersService.create(dto, actor);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Get work order detail by UUID' })
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.workOrdersService.findOneByUuid(uuid, actor);
  }

  @Patch(':uuid')
  @ApiOperation({ summary: 'Update permitted work order fields' })
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: UpdateWorkOrderDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.workOrdersService.update(uuid, dto, actor);
  }

  @Post(':uuid/assign')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN, UserRole.SERVICE_MANAGER)
  @ApiOperation({ summary: 'Assign or reassign a work order (Admin or Service Manager)' })
  assign(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: AssignWorkOrderDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.workOrdersService.assign(uuid, dto, actor);
  }

  @Post(':uuid/transitions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Apply a validated work-order status transition' })
  transition(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: TransitionWorkOrderDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.workOrdersService.transition(uuid, dto, actor);
  }

  @Get(':uuid/activities')
  @ApiOperation({ summary: 'List chronological work-order activity timeline' })
  findActivities(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.workOrdersService.findActivities(uuid, actor);
  }

  @Post(':uuid/activities')
  @ApiOperation({ summary: 'Add a progress note to a work order' })
  addNote(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: AddWorkOrderNoteDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.workOrdersService.addNote(uuid, dto, actor);
  }
}
