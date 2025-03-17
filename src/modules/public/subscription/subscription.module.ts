import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubscriptionPlan } from './subscription-plan.entity';
import { Subscription, Module as ModuleEntity } from '../tenants/tenant.entity';
import { SubscriptionPlanService } from './subscription.service';
import { SubscriptionsController } from './subscription.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Subscription, SubscriptionPlan, ModuleEntity]),
  ],
  providers: [SubscriptionPlanService],
  controllers: [SubscriptionsController],
})
export class SubscriptionModule {}
