import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { ApiConfigService } from '../shared/services/api-config.service';
import { QueueMetadata } from './metadata/QueueMetadata';
import { DocumentActivityProducer } from './producers/documentActivity.producer';

@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [],
      inject: [ApiConfigService],
      useFactory: (configService: ApiConfigService) => ({
        redis: {
          host: configService.getRedisConfig().redis.host,
          port: configService.getRedisConfig().redis.port,
          password: configService.getRedisConfig().redis.password,
          tls: configService.getRedisConfig().redisTlsConnectionEnabled
            ? {
                host: configService.getRedisConfig().redis.host,
                port: configService.getRedisConfig().redis.port,
                password: configService.getRedisConfig().redis.password,
              }
            : undefined,
        },
        settings: {
          lockDuration: 10 * 60 * 1000, // 10 minutes
          stalledInterval: 2 * 60 * 1000, // 2 minutes
        },
        defaultJobOptions: {
          removeOnComplete: true,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          attempts: 3,
        },
      }),
    }),
    BullModule.registerQueue({
      name: QueueMetadata.document.queueName,
    }),
  ],
  providers: [DocumentActivityProducer],
  exports: [BullModule, DocumentActivityProducer],
})
export class QueueModule {}
