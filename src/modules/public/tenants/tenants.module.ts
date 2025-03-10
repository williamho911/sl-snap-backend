import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Subscription, Tenant } from './tenant.entity';
import { TenantsController } from './tenants.controller';
import { TenantsService } from './tenants.service';
import { RedisModule } from '../../../redis/redis.module';

@Module({
  imports: [TypeOrmModule.forFeature([Tenant, Subscription]), RedisModule],
  providers: [TenantsService],
  controllers: [TenantsController],
})
export class TenantsModule {}
