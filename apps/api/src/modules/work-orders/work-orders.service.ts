import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
  ActivityType,
  AuthUser,
  PaginatedResponse,
  UserRole,
  WorkOrderActivityItem,
  WorkOrderPriority,
  WorkOrderStatus,
  WorkOrderSummary,
} from "@ssm/shared-types";
import { DataSource, EntityManager, Repository } from "typeorm";
import { paginateQueryBuilder } from "../../common/utils/pagination.util";
import { Asset } from "../assets/entities/asset.entity";
import { Category } from "../categories/entities/category.entity";
import { Team } from "../teams/entities/team.entity";
import { User } from "../users/entities/user.entity";
import {
  AddWorkOrderNoteDto,
  AssignWorkOrderDto,
  CreateWorkOrderDto,
  QueryWorkOrdersDto,
  TransitionWorkOrderDto,
  UpdateWorkOrderDto,
} from "./dto/work-order.dto";
import { WorkOrderActivity } from "./entities/work-order-activity.entity";
import { WorkOrder } from "./entities/work-order.entity";
import { WorkOrderNumberService } from "./work-order-number.service";
import {
  isWorkOrderOverdue,
  TERMINAL_STATUSES,
  validateWorkOrderTransition,
} from "./work-order-workflow";

@Injectable()
export class WorkOrdersService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly numberService: WorkOrderNumberService,
    @InjectRepository(WorkOrder)
    private readonly workOrderRepository: Repository<WorkOrder>,
    @InjectRepository(WorkOrderActivity)
    private readonly activityRepository: Repository<WorkOrderActivity>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Asset)
    private readonly assetRepository: Repository<Asset>,
    @InjectRepository(Team)
    private readonly teamRepository: Repository<Team>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  toSummary(wo: WorkOrder): WorkOrderSummary {
    return {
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
    };
  }

  async findAll(
    query: QueryWorkOrdersDto,
    actor: AuthUser,
  ): Promise<PaginatedResponse<WorkOrderSummary>> {
    const qb = this.workOrderRepository
      .createQueryBuilder("wo")
      .leftJoinAndSelect("wo.requester", "requester")
      .leftJoinAndSelect("wo.assignee", "assignee")
      .leftJoinAndSelect("wo.team", "team")
      .leftJoinAndSelect("wo.category", "category")
      .leftJoinAndSelect("wo.asset", "asset");

    if (actor.role === UserRole.REQUESTER) {
      qb.andWhere("wo.requesterId = :actorId", { actorId: actor.id });
    } else if (actor.role === UserRole.TECHNICIAN) {
      if (actor.teamId) {
        qb.andWhere("(wo.assigneeId = :actorId OR wo.teamId = :teamId)", {
          actorId: actor.id,
          teamId: actor.teamId,
        });
      } else {
        qb.andWhere("wo.assigneeId = :actorId", { actorId: actor.id });
      }
    }

    if (query.status) {
      qb.andWhere("wo.status = :status", { status: query.status });
    }
    if (query.priority) {
      qb.andWhere("wo.priority = :priority", { priority: query.priority });
    }
    if (query.categoryUuid) {
      qb.andWhere("category.uuid = :categoryUuid", {
        categoryUuid: query.categoryUuid,
      });
    }
    if (query.assigneeUuid) {
      qb.andWhere("assignee.uuid = :assigneeUuid", {
        assigneeUuid: query.assigneeUuid,
      });
    }
    if (query.teamUuid) {
      qb.andWhere("team.uuid = :teamUuid", { teamUuid: query.teamUuid });
    }
    if (query.assetUuid) {
      qb.andWhere("asset.uuid = :assetUuid", { assetUuid: query.assetUuid });
    }
    if (query.overdue === true) {
      qb.andWhere("wo.dueDate IS NOT NULL AND wo.dueDate < :now", {
        now: new Date(),
      }).andWhere("wo.status NOT IN (:...terminalStatuses)", {
        terminalStatuses: Array.from(TERMINAL_STATUSES),
      });
    } else if (query.overdue === false) {
      qb.andWhere(
        "(wo.dueDate IS NULL OR wo.dueDate >= :now OR wo.status IN (:...terminalStatuses))",
        {
          now: new Date(),
          terminalStatuses: Array.from(TERMINAL_STATUSES),
        },
      );
    }
    if (query.dateFrom) {
      qb.andWhere("wo.createdAt >= :dateFrom", {
        dateFrom: new Date(query.dateFrom),
      });
    }
    if (query.dateTo) {
      qb.andWhere("wo.createdAt <= :dateTo", {
        dateTo: new Date(query.dateTo),
      });
    }
    if (query.search?.trim()) {
      qb.andWhere(
        "(wo.workOrderNumber ILIKE :search OR wo.subject ILIKE :search OR wo.description ILIKE :search)",
        { search: `%${query.search.trim()}%` },
      );
    }

    const sortColumnMap: Record<QueryWorkOrdersDto["sortBy"], string> = {
      createdAt: "wo.createdAt",
      updatedAt: "wo.updatedAt",
      dueDate: "wo.dueDate",
      priority: "wo.priority",
    };
    qb.orderBy(sortColumnMap[query.sortBy], query.sortOrder ?? "DESC");

    return paginateQueryBuilder(qb, query, (wo) => this.toSummary(wo));
  }

  async findOneByUuid(
    uuid: string,
    actor: AuthUser,
  ): Promise<WorkOrderSummary> {
    const wo = await this.loadAccessibleWorkOrder(uuid, actor);
    return this.toSummary(wo);
  }

  async create(
    dto: CreateWorkOrderDto,
    actor: AuthUser,
  ): Promise<WorkOrderSummary> {
    const category = await this.categoryRepository.findOne({
      where: { uuid: dto.categoryUuid },
    });
    if (!category || !category.isActive) {
      throw new NotFoundException("Active category not found");
    }

    let assetId: string | null = null;
    if (dto.assetUuid) {
      const asset = await this.assetRepository.findOne({
        where: { uuid: dto.assetUuid },
      });
      if (!asset) {
        throw new NotFoundException("Referenced asset not found");
      }
      assetId = asset.id;
    }

    const createdUuid = await this.dataSource.transaction(async (manager) => {
      const workOrderNumber = await this.numberService.generate(manager);
      const woRepo = manager.getRepository(WorkOrder);
      const actRepo = manager.getRepository(WorkOrderActivity);

      const wo = await woRepo.save(
        woRepo.create({
          workOrderNumber,
          subject: dto.subject,
          description: dto.description,
          status: WorkOrderStatus.OPEN,
          priority: dto.priority ?? WorkOrderPriority.MEDIUM,
          requesterId: actor.id,
          categoryId: category.id,
          assetId,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        }),
      );

      await actRepo.save(
        actRepo.create({
          workOrderId: wo.id,
          actorId: actor.id,
          activityType: ActivityType.CREATED,
          previousValue: null,
          newValue: WorkOrderStatus.OPEN,
          description: `Work order ${wo.workOrderNumber} created.`,
        }),
      );

      return wo.uuid;
    });

    return this.findOneByUuid(createdUuid, actor);
  }

  async update(
    uuid: string,
    dto: UpdateWorkOrderDto,
    actor: AuthUser,
  ): Promise<WorkOrderSummary> {
    const wo = await this.loadAccessibleWorkOrder(uuid, actor);
    const isManagerOrAdmin =
      actor.role === UserRole.ADMIN || actor.role === UserRole.SERVICE_MANAGER;

    if (!isManagerOrAdmin) {
      const isOwnOpen =
        actor.role === UserRole.REQUESTER &&
        wo.requesterId === actor.id &&
        wo.status === WorkOrderStatus.OPEN;
      if (!isOwnOpen) {
        throw new ForbiddenException(
          "Only managers/admins or requesters of OPEN tickets may edit fields",
        );
      }
      if (dto.priority !== undefined || dto.dueDate !== undefined) {
        throw new ForbiddenException(
          "Only managers or admins may modify priority or due date",
        );
      }
    }

    if (TERMINAL_STATUSES.has(wo.status)) {
      throw new BadRequestException(
        `Cannot edit work order in terminal status ${wo.status}`,
      );
    }

    const previousPriority = wo.priority;

    if (dto.categoryUuid !== undefined) {
      const category = await this.categoryRepository.findOne({
        where: { uuid: dto.categoryUuid },
      });
      if (!category || !category.isActive) {
        throw new NotFoundException("Active category not found");
      }
      wo.categoryId = category.id;
      wo.category = category;
    }

    if (dto.assetUuid !== undefined) {
      if (dto.assetUuid === null) {
        wo.assetId = null;
        wo.asset = null;
      } else {
        const asset = await this.assetRepository.findOne({
          where: { uuid: dto.assetUuid },
        });
        if (!asset) {
          throw new NotFoundException("Referenced asset not found");
        }
        wo.assetId = asset.id;
        wo.asset = asset;
      }
    }

    if (dto.subject !== undefined) wo.subject = dto.subject;
    if (dto.description !== undefined) wo.description = dto.description;
    if (dto.priority !== undefined) wo.priority = dto.priority;
    if (dto.dueDate !== undefined) {
      wo.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(WorkOrder).save(wo);
      if (dto.priority !== undefined && dto.priority !== previousPriority) {
        await manager.getRepository(WorkOrderActivity).save(
          manager.getRepository(WorkOrderActivity).create({
            workOrderId: wo.id,
            actorId: actor.id,
            activityType: ActivityType.PRIORITY_CHANGED,
            previousValue: previousPriority,
            newValue: dto.priority,
            description: `Priority changed from ${previousPriority} to ${dto.priority}.`,
          }),
        );
      }
    });

    return this.findOneByUuid(wo.uuid, actor);
  }

  async assign(
    uuid: string,
    dto: AssignWorkOrderDto,
    actor: AuthUser,
  ): Promise<WorkOrderSummary> {
    if (dto.assigneeUuid === undefined && dto.teamUuid === undefined) {
      throw new BadRequestException(
        "Provide at least assigneeUuid or teamUuid to assign",
      );
    }

    const wo = await this.loadAccessibleWorkOrder(uuid, actor);
    if (TERMINAL_STATUSES.has(wo.status)) {
      throw new BadRequestException(
        `Cannot assign work order in status ${wo.status}`,
      );
    }

    let assigneeName: string | null = wo.assignee?.name ?? null;
    if (dto.assigneeUuid !== undefined) {
      if (dto.assigneeUuid === null) {
        wo.assigneeId = null;
        wo.assignee = null;
        assigneeName = null;
      } else {
        const assignee = await this.userRepository.findOne({
          where: { uuid: dto.assigneeUuid },
        });
        if (!assignee || !assignee.isActive) {
          throw new NotFoundException("Active assignee user not found");
        }
        wo.assigneeId = assignee.id;
        wo.assignee = assignee;
        assigneeName = assignee.name;
      }
    }

    let teamName: string | null = wo.team?.name ?? null;
    if (dto.teamUuid !== undefined) {
      if (dto.teamUuid === null) {
        wo.teamId = null;
        wo.team = null;
        teamName = null;
      } else {
        const team = await this.teamRepository.findOne({
          where: { uuid: dto.teamUuid },
        });
        if (!team || !team.isActive) {
          throw new NotFoundException("Active team not found");
        }
        wo.teamId = team.id;
        wo.team = team;
        teamName = team.name;
      }
    }

    const previousStatus = wo.status;
    if (
      wo.status === WorkOrderStatus.OPEN &&
      (wo.assigneeId !== null || wo.teamId !== null)
    ) {
      wo.status = WorkOrderStatus.ASSIGNED;
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(WorkOrder).save(wo);
      const actRepo = manager.getRepository(WorkOrderActivity);
      const targetSummary = [
        assigneeName ? `Assignee: ${assigneeName}` : null,
        teamName ? `Team: ${teamName}` : null,
      ]
        .filter(Boolean)
        .join(" | ");

      await actRepo.save(
        actRepo.create({
          workOrderId: wo.id,
          actorId: actor.id,
          activityType: ActivityType.ASSIGNED,
          previousValue: null,
          newValue: targetSummary || "Unassigned",
          description: dto.note ?? (targetSummary || "Assignment updated."),
        }),
      );

      if (wo.status !== previousStatus) {
        await actRepo.save(
          actRepo.create({
            workOrderId: wo.id,
            actorId: actor.id,
            activityType: ActivityType.STATUS_CHANGED,
            previousValue: previousStatus,
            newValue: wo.status,
            description: `Status transitioned from ${previousStatus} to ${wo.status}.`,
          }),
        );
      }
    });

    return this.findOneByUuid(wo.uuid, actor);
  }

  async transition(
    uuid: string,
    dto: TransitionWorkOrderDto,
    actor: AuthUser,
  ): Promise<WorkOrderSummary> {
    await this.dataSource.transaction(async (manager) => {
      const wo = await this.loadLockedWorkOrder(manager, uuid, actor);
      const previousStatus = wo.status;

      validateWorkOrderTransition({
        currentStatus: previousStatus,
        nextStatus: dto.status,
        actorRole: actor.role,
        isAssignee: wo.assigneeId === actor.id,
        isRequester: wo.requesterId === actor.id,
        resolutionSummary: dto.resolutionSummary,
        reason: dto.reason,
      });

      const now = new Date();
      wo.status = dto.status;
      if (dto.status === WorkOrderStatus.RESOLVED) {
        wo.resolutionSummary = dto.resolutionSummary!.trim();
        wo.resolvedAt = wo.resolvedAt ?? now;
        wo.resolvedAssigneeId = wo.resolvedAssigneeId ?? wo.assigneeId;
        wo.resolvedTeamId = wo.resolvedTeamId ?? wo.teamId;
      } else if (dto.status === WorkOrderStatus.CLOSED) {
        wo.closedAt = now;
      }

      const activityType =
        dto.status === WorkOrderStatus.RESOLVED
          ? ActivityType.RESOLVED
          : dto.status === WorkOrderStatus.CLOSED
            ? ActivityType.CLOSED
            : dto.status === WorkOrderStatus.CANCELLED
              ? ActivityType.CANCELLED
              : ActivityType.STATUS_CHANGED;

      const activityDescription =
        dto.status === WorkOrderStatus.RESOLVED
          ? dto.resolutionSummary!.trim()
          : dto.status === WorkOrderStatus.CANCELLED
            ? dto.reason!.trim()
            : `Status transitioned from ${previousStatus} to ${dto.status}.`;

      await manager.getRepository(WorkOrder).save(wo);
      await manager.getRepository(WorkOrderActivity).save(
        manager.getRepository(WorkOrderActivity).create({
          workOrderId: wo.id,
          actorId: actor.id,
          activityType,
          previousValue: previousStatus,
          newValue: dto.status,
          description: activityDescription,
        }),
      );
    });

    return this.findOneByUuid(uuid, actor);
  }

  async findActivities(
    uuid: string,
    actor: AuthUser,
  ): Promise<WorkOrderActivityItem[]> {
    const wo = await this.loadAccessibleWorkOrder(uuid, actor);
    const activities = await this.activityRepository.find({
      where: { workOrderId: wo.id },
      relations: { actor: true },
      order: { createdAt: "ASC", id: "ASC" },
    });

    return activities.map((act) => ({
      uuid: act.uuid,
      activityType: act.activityType,
      previousValue: act.previousValue,
      newValue: act.newValue,
      description: act.description,
      actor: {
        uuid: act.actor.uuid,
        name: act.actor.name,
        email: act.actor.email,
        role: act.actor.role,
      },
      createdAt: act.createdAt.toISOString(),
    }));
  }

  async addNote(
    uuid: string,
    dto: AddWorkOrderNoteDto,
    actor: AuthUser,
  ): Promise<WorkOrderActivityItem> {
    const wo = await this.loadAccessibleWorkOrder(uuid, actor);

    if (
      actor.role === UserRole.TECHNICIAN &&
      wo.assigneeId !== actor.id &&
      (!actor.teamId || wo.teamId !== actor.teamId)
    ) {
      throw new ForbiddenException(
        "Cannot add notes outside your assigned scope",
      );
    }

    const saved = await this.dataSource.transaction(
      async (manager: EntityManager) => {
        const actRepo = manager.getRepository(WorkOrderActivity);
        return actRepo.save(
          actRepo.create({
            workOrderId: wo.id,
            actorId: actor.id,
            activityType: ActivityType.NOTE_ADDED,
            previousValue: null,
            newValue: null,
            description: dto.description,
          }),
        );
      },
    );

    return {
      uuid: saved.uuid,
      activityType: saved.activityType,
      previousValue: saved.previousValue,
      newValue: saved.newValue,
      description: saved.description,
      actor: {
        uuid: actor.uuid,
        name: actor.name,
        email: actor.email,
        role: actor.role,
      },
      createdAt: saved.createdAt.toISOString(),
    };
  }

  private async loadLockedWorkOrder(
    manager: EntityManager,
    uuid: string,
    actor: AuthUser,
  ): Promise<WorkOrder> {
    const wo = await manager
      .getRepository(WorkOrder)
      .createQueryBuilder("wo")
      .setLock("pessimistic_write")
      .where("wo.uuid = :uuid", { uuid })
      .getOne();

    if (!wo) {
      throw new NotFoundException("Work order not found");
    }

    this.assertWorkOrderAccess(wo, actor);
    return wo;
  }

  private assertWorkOrderAccess(wo: WorkOrder, actor: AuthUser): void {
    if (actor.role === UserRole.REQUESTER && wo.requesterId !== actor.id) {
      throw new ForbiddenException("You can only access your own work orders");
    }

    if (actor.role === UserRole.TECHNICIAN) {
      const isAssignedUser = wo.assigneeId === actor.id;
      const isTeamMember = Boolean(actor.teamId && wo.teamId === actor.teamId);
      if (!isAssignedUser && !isTeamMember) {
        throw new ForbiddenException(
          "You can only access work orders assigned to you or your team",
        );
      }
    }
  }

  private async loadAccessibleWorkOrder(
    uuid: string,
    actor: AuthUser,
  ): Promise<WorkOrder> {
    const wo = await this.workOrderRepository.findOne({
      where: { uuid },
      relations: {
        requester: true,
        assignee: true,
        team: true,
        category: true,
        asset: true,
      },
    });
    if (!wo) {
      throw new NotFoundException("Work order not found");
    }

    this.assertWorkOrderAccess(wo, actor);
    return wo;
  }
}
