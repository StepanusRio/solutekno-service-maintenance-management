import { ActivityType } from '@ssm/shared-types';
import {
  Column,
  CreateDateColumn,
  Entity,
  Generated,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { User } from '../../users/entities/user.entity';
import type { WorkOrder } from './work-order.entity';

/**
 * Append-only work-order activity & audit trail.
 */
@Entity({ name: 'work_order_activities' })
@Index('idx_wo_activities_work_order_created', ['workOrderId', 'createdAt'])
@Index('idx_wo_activities_actor_id', ['actorId'])
export class WorkOrderActivity {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Column({ type: 'uuid', unique: true })
  @Generated('uuid')
  uuid!: string;

  @Column({ name: 'work_order_id', type: 'bigint' })
  workOrderId!: string;

  @ManyToOne('WorkOrder', 'activities', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'work_order_id' })
  workOrder!: WorkOrder;

  @Column({ name: 'actor_id', type: 'bigint' })
  actorId!: string;

  @ManyToOne('User', 'activities', { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'actor_id' })
  actor!: User;

  @Column({ name: 'activity_type', type: 'varchar', length: 40 })
  activityType!: ActivityType;

  @Column({ name: 'previous_value', type: 'varchar', length: 255, nullable: true })
  previousValue!: string | null;

  @Column({ name: 'new_value', type: 'varchar', length: 255, nullable: true })
  newValue!: string | null;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
