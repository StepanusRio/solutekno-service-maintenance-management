import { Asset } from '../modules/assets/entities/asset.entity';
import { Category } from '../modules/categories/entities/category.entity';
import { Team } from '../modules/teams/entities/team.entity';
import { User } from '../modules/users/entities/user.entity';
import { WorkOrderActivity } from '../modules/work-orders/entities/work-order-activity.entity';
import { WorkOrder } from '../modules/work-orders/entities/work-order.entity';

export const DATABASE_ENTITIES = [
  Team,
  User,
  Category,
  Asset,
  WorkOrder,
  WorkOrderActivity,
];
