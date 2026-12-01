import { AssetCondition } from '@ssm/shared-types';
import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import type { Category } from '../../categories/entities/category.entity';
import type { WorkOrder } from '../../work-orders/entities/work-order.entity';

@Entity({ name: 'assets' })
@Index('idx_assets_category_id', ['categoryId'])
@Index('idx_assets_condition', ['condition'])
export class Asset extends BaseEntity {
  @Column({ name: 'asset_code', type: 'varchar', length: 64, unique: true })
  assetCode!: string;

  @Column({ type: 'varchar', length: 160 })
  name!: string;

  @Column({ name: 'category_id', type: 'bigint', nullable: true })
  categoryId!: string | null;

  @ManyToOne('Category', 'assets', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'category_id' })
  category!: Category | null;

  @Column({ type: 'varchar', length: 160 })
  location!: string;

  @Column({ type: 'varchar', length: 40, default: AssetCondition.OPERATIONAL })
  condition!: AssetCondition;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @OneToMany('WorkOrder', 'asset')
  workOrders!: WorkOrder[];
}
