import { WorkOrderPriority, WorkOrderStatus } from '@ssm/shared-types';
import {
  Column,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import type { Asset } from '../../assets/entities/asset.entity';
import type { Category } from '../../categories/entities/category.entity';
import type { Team } from '../../teams/entities/team.entity';
import type { User } from '../../users/entities/user.entity';
import type { WorkOrderActivity } from './work-order-activity.entity';

@Entity({ name: 'work_orders' })
@Index('idx_work_orders_status', ['status'])
@Index('idx_work_orders_priority', ['priority'])
@Index('idx_work_orders_requester_id', ['requesterId'])
@Index('idx_work_orders_assignee_id', ['assigneeId'])
@Index('idx_work_orders_team_id', ['teamId'])
@Index('idx_work_orders_category_id', ['categoryId'])
@Index('idx_work_orders_asset_id', ['assetId'])
@Index('idx_work_orders_created_at', ['createdAt'])
@Index('idx_work_orders_deleted_at', ['deletedAt'])
export class WorkOrder extends BaseEntity {
  @Column({ name: 'work_order_number', type: 'varchar', length: 40, unique: true })
  workOrderNumber!: string;

  @Column({ type: 'varchar', length: 200 })
  subject!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'varchar', length: 32, default: WorkOrderStatus.OPEN })
  status!: WorkOrderStatus;

  @Column({ type: 'varchar', length: 32, default: WorkOrderPriority.MEDIUM })
  priority!: WorkOrderPriority;

  @Column({ name: 'requester_id', type: 'bigint' })
  requesterId!: string;

  @ManyToOne('User', 'requestedWorkOrders', { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'requester_id' })
  requester!: User;

  @Column({ name: 'assignee_id', type: 'bigint', nullable: true })
  assigneeId!: string | null;

  @ManyToOne('User', 'assignedWorkOrders', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assignee_id' })
  assignee!: User | null;

  @Column({ name: 'team_id', type: 'bigint', nullable: true })
  teamId!: string | null;

  @ManyToOne('Team', 'workOrders', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'team_id' })
  team!: Team | null;

  @Column({ name: 'category_id', type: 'bigint' })
  categoryId!: string;

  @ManyToOne('Category', 'workOrders', { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'category_id' })
  category!: Category;

  @Column({ name: 'asset_id', type: 'bigint', nullable: true })
  assetId!: string | null;

  @ManyToOne('Asset', 'workOrders', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'asset_id' })
  asset!: Asset | null;

  @Column({ name: 'due_date', type: 'timestamptz', nullable: true })
  dueDate!: Date | null;

  @Column({ name: 'resolution_summary', type: 'text', nullable: true })
  resolutionSummary!: string | null;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt!: Date | null;

  @Column({ name: 'resolved_assignee_id', type: 'bigint', nullable: true })
  resolvedAssigneeId!: string | null;

  @ManyToOne('User', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'resolved_assignee_id' })
  resolvedAssignee!: User | null;

  @Column({ name: 'resolved_team_id', type: 'bigint', nullable: true })
  resolvedTeamId!: string | null;

  @ManyToOne('Team', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'resolved_team_id' })
  resolvedTeam!: Team | null;

  @Column({ name: 'closed_at', type: 'timestamptz', nullable: true })
  closedAt!: Date | null;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;

  @OneToMany('WorkOrderActivity', 'workOrder')
  activities!: WorkOrderActivity[];
}
