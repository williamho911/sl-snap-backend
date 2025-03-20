import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tenant } from '../tenants/tenant.entity';
import { RedisModule } from '../../../redis/redis.module';
import { ExternalController } from './external.controller';
import { SharedModule } from '../../../shared/shared.module';

@Module({
  imports: [TypeOrmModule.forFeature([Tenant]), RedisModule, SharedModule],
  controllers: [ExternalController],
})
export class ExternalModule {}
