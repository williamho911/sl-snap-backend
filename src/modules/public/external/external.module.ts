import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tenant } from '../tenants/tenant.entity';
import { RedisModule } from '../../../redis/redis.module';
import { ExternalController } from './external.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Tenant]), RedisModule],
  controllers: [ExternalController],
})
export class ExternalModule {}
