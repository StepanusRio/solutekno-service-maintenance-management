import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Asset } from '../assets/entities/asset.entity';
import { Category } from '../categories/entities/category.entity';
import { Team } from '../teams/entities/team.entity';
import { User } from '../users/entities/user.entity';
import { WorkOrderActivity } from './entities/work-order-activity.entity';
import { WorkOrder } from './entities/work-order.entity';
import { WorkOrderNumberService } from './work-order-number.service';
import { WorkOrdersController } from './work-orders.controller';
import { WorkOrdersService } from './work-orders.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WorkOrder,
      WorkOrderActivity,
      Category,
      Asset,
      Team,
      User,
    ]),
  ],
  controllers: [WorkOrdersController],
  providers: [WorkOrdersService, WorkOrderNumberService],
  exports: [WorkOrdersService, WorkOrderNumberService],
})
export class WorkOrdersModule {}
