import { Controller, UseInterceptors, ClassSerializerInterceptor, Get, Param, Body, Patch } from "@nestjs/common";
import { RoleName } from "../user/users.constant";
import { Roles } from '../../../decorators/roles.decorator';
import { TenantSettingsService } from "./setting.service";

@Controller('tenant-settings')
@UseInterceptors(ClassSerializerInterceptor)
export class TenantSettingsController {
    constructor(
        private readonly tenantSettingsService: TenantSettingsService
    ){}

    @Get('llm-models')
    @Roles(RoleName.Superuser, RoleName.Admin)
    async getLLMModels() {
        return await this.tenantSettingsService.getLLMModels();
    }

    @Patch('llm-models/:id')
    @Roles(RoleName.Superuser, RoleName.Admin)
    async updateLLMModel(@Param('id') id: string, @Body() updateData: any) {
        return await this.tenantSettingsService.updateLLMModel(id, updateData);
    }
}