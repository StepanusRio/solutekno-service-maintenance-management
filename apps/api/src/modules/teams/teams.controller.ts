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
import { ACCESS_TOKEN_COOKIE } from '../auth/auth.constants';
import { CreateTeamDto, QueryTeamsDto, UpdateTeamDto } from './dto/team.dto';
import { TeamsService } from './teams.service';

@ApiTags('teams')
@ApiBearerAuth()
@ApiCookieAuth(ACCESS_TOKEN_COOKIE)
@Controller('teams')
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  @Get()
  @ApiOperation({ summary: 'List teams with search, filter, and pagination' })
  findAll(@Query() query: QueryTeamsDto) {
    return this.teamsService.findAll(query);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Get team detail by UUID' })
  findOne(@Param('uuid', ParseUUIDPipe) uuid: string) {
    return this.teamsService.findOneByUuid(uuid);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new team (Admin only)' })
  create(@Body() dto: CreateTeamDto) {
    return this.teamsService.create(dto);
  }

  @Patch(':uuid')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a team (Admin only)' })
  update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: UpdateTeamDto,
  ) {
    return this.teamsService.update(uuid, dto);
  }
}
