import { UserRole } from '@ssm/shared-types';
import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import type { Team } from '../../teams/entities/team.entity';
import type { WorkOrderActivity } from '../../work-orders/entities/work-order-activity.entity';
import type { WorkOrder } from '../../work-orders/entities/work-order.entity';

@Entity({ name: 'users' })
@Index('idx_users_team_id', ['teamId'])
@Index('idx_users_role', ['role'])
export class User extends BaseEntity {
  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255, select: false })
  passwordHash!: string;

  @Column({ type: 'varchar', length: 40, default: UserRole.REQUESTER })
  role!: UserRole;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'token_version', type: 'int', default: 1 })
  tokenVersion!: number;

  @Column({ name: 'team_id', type: 'bigint', nullable: true })
  teamId!: string | null;

  @ManyToOne('Team', 'members', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'team_id' })
  team!: Team | null;

  @OneToMany('WorkOrder', 'requester')
  requestedWorkOrders!: WorkOrder[];

  @OneToMany('WorkOrder', 'assignee')
  assignedWorkOrders!: WorkOrder[];

  @OneToMany('WorkOrderActivity', 'actor')
  activities!: WorkOrderActivity[];

  @BeforeInsert()
  @BeforeUpdate()
  normalizeEmail() {
    if (this.email) {
      this.email = this.email.trim().toLowerCase();
    }
  }
}
