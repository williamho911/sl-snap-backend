import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ClsModule } from 'nestjs-cls';

import { DatabaseModule } from './database';
import { TenantsModule } from './modules/public/tenants/tenants.module';
import { TenancyModule } from './modules/tenancy/tenancy.module';
import { UsersModule } from './modules/tenant/user/users.module';
import { SharedModule } from './shared/shared.module';
import { ApiConfigService } from './shared/services/api-config.service';
import { AuthModule } from './modules/tenant/auth/auth.module';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './modules/tenant/auth/guards/jwt-auth.guard';
import { RedisModule } from './redis/redis.module';
import { ExternalModule } from './modules/public/external/external.module';
import { SubscriptionModule } from './modules/public/subscription/subscription.module';
import { ProxyModule } from './modules/tenant/proxy/proxy.module';

@Module({
  imports: [
    AuthModule,
    RedisModule,
    SubscriptionModule,
    DatabaseModule,
    TenantsModule,
    TenancyModule,
    UsersModule,
    SharedModule,
    ExternalModule,
    ProxyModule,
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
  ],
})
export class AppModule {}
