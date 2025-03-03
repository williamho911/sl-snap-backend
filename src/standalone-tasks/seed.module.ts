import { Module } from '@nestjs/common';
import { SeedService } from './seed.service';
import { Tenant } from '../modules/public/tenants/tenant.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubscriptionPlan } from '../modules/public/subscription/subscription-plan.entity';
import { Subscription } from 'rxjs';

@Module({
  imports: [TypeOrmModule.forFeature([Tenant, Subscription, SubscriptionPlan])],
  providers: [SeedService],
  exports: [SeedService],
})
export class SeedModule {}
