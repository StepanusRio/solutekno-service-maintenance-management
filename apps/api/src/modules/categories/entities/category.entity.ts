import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import type { Asset } from '../../assets/entities/asset.entity';
import type { WorkOrder } from '../../work-orders/entities/work-order.entity';

@Entity({ name: 'categories' })
export class Category extends BaseEntity {
  @Column({ type: 'varchar', length: 100, unique: true })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @OneToMany('Asset', 'category')
  assets!: Asset[];

  @OneToMany('WorkOrder', 'category')
  workOrders!: WorkOrder[];
}
