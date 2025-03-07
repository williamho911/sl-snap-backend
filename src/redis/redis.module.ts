import { Module } from '@nestjs/common';
import { RedisService } from './redis.service';
import {
  RedisModule as RedisBaseModule,
  RedisModuleOptions,
} from '@liaoliaots/nestjs-redis';
import { ApiConfigService } from '../shared/services/api-config.service';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    RedisBaseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ApiConfigService],
      useFactory: (configService: ApiConfigService): RedisModuleOptions => {
        const { redis, redisTlsConnectionEnabled } =
          configService.getRedisConfig();
        return {
          readyLog: true,
          config: {
            maxRetriesPerRequest: null,
            enableReadyCheck: true,
            namespace: 'default',
            db: 0,
            tls: redisTlsConnectionEnabled
              ? {
                host: redis.host,
                port: redis.port,
              }
              : undefined,
            ...redis,
          },
        };
      },
    }),
  ],
  providers: [RedisService],
  exports: [RedisService],
  controllers: [],
})
export class RedisModule {}
