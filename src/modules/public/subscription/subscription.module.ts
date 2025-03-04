import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubscriptionPlan } from './subscription-plan.entity';
import { Subscription } from '../tenants/tenant.entity';
import { SubscriptionPlanService } from './subscription.service';
import { SubscriptionsController } from './subscription.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Subscription, SubscriptionPlan])],
  providers: [SubscriptionPlanService],
  controllers: [SubscriptionsController],
})
export class SubscriptionModule {}
