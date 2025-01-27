import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SharedModule } from './shared/shared.module.ts';
import { ThrottlerModule } from '@nestjs/throttler';
import { ApiConfigService } from './shared/services/api-config.service.ts';
import { TenantsModule } from './modules/public/tenants/tenants.module.ts';
import { TenancyModule } from './modules/tenancy/tenancy.module.ts';
import {DatabaseModule} from "./database";
import {ClsModule} from "nestjs-cls";

@Module({
  imports: [
    DatabaseModule,
    TenantsModule,
    TenancyModule,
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
  providers: [],
})
export class AppModule {}
