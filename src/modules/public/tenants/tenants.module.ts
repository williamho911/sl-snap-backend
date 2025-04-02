import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Subscription, Tenant } from './tenant.entity';
import { TenantsController } from './tenants.controller';
import { TenantsService } from './tenants.service';
import { RedisModule } from '../../../redis/redis.module';
import { SubscriptionPlan } from '../subscription/subscription-plan.entity';
import { ProxyModule } from '../../tenant/proxy/proxy.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Tenant, Subscription, SubscriptionPlan]),
    RedisModule,
    ProxyModule,
  ],
  providers: [TenantsService],
  controllers: [TenantsController],
})
export class TenantsModule {}
