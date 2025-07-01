import { Module } from "@nestjs/common";
import { TenantSettingsService } from "./setting.service";
import { TenantSettingsController } from "./setting.controller";

@Module({
    controllers: [TenantSettingsController],
    providers: [TenantSettingsService],
    exports: [TenantSettingsService],
    imports: [],
  })
  export class TenantSettingsModule {}