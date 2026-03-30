import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ClsModule } from 'nestjs-cls';
import { SharedModule } from './shared/shared.module';
import { ApiConfigService } from './shared/services/api-config.service';
import { DatabaseModule } from './database';
import { TenantsModule } from './modules/public/tenants/tenants.module';
import { HealthModule } from './modules/public/health/health.module';
import { AuthModule } from './modules/tenant/auth/auth.module';
import { RedisModule } from './redis/redis.module';
import { SubscriptionModule } from './modules/public/subscription/subscription.module';
import { TenancyModule } from './modules/tenancy/tenancy.module';
import { UsersModule } from './modules/tenant/user/users.module';
import { ExternalModule } from './modules/public/external/external.module';
import { ProxyModule } from './modules/tenant/proxy/proxy.module';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './modules/tenant/auth/guards/jwt-auth.guard';
import { DocumentModule } from './modules/tenant/document/document.module';
import { CustomFieldsModule } from './modules/tenant/custom-field/custom-fields.module';
import { ClassificationSchemaModule } from './modules/tenant/classification-schema/classification-schema.module';
import { QueueModule } from './queues/queue.module';
import { TenantSettingsModule } from './modules/tenant/setting/setting.module';
import { AmaModule } from './modules/tenant/ama/ama.module';
import { TokenDeductionConsumerService } from './services/token-deduction-consumer.service';

@Module({
  imports: [
    AuthModule,
    RedisModule,
    SubscriptionModule,
    DatabaseModule,
    TenantsModule,
    HealthModule,
    TenancyModule,
    UsersModule,
    SharedModule,
    ExternalModule,
    ProxyModule,
    DocumentModule,
    CustomFieldsModule,
    ClassificationSchemaModule,
    QueueModule,
    TenantSettingsModule,
    AmaModule,
    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
      },
    }),
    ThrottlerModule.forRootAsync({
      imports: [SharedModule],
      useFactory: (configService: ApiConfigService) => ({
        throttlers: [configService.throttlerConfigs],
      }),
      inject: [ApiConfigService],
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    TokenDeductionConsumerService,
  ],
})
export class AppModule {}
