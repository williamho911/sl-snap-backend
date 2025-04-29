import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { TenantsService } from './tenants.service';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../../tenant/user/users.constant';
import { TenantSearchQueryDto } from './dto/TenantSearchQuery.dto';
import { getPaginationRequestParams } from '../../../common/dto/BaseQuery.dto';

@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  @Roles(RoleName.Superuser)
  async create(@Body() createTenantDto: CreateTenantDto) {
    await this.tenantsService.create(createTenantDto);
  }

  @Get()
  @Roles(RoleName.Superuser, RoleName.UserAdmin, RoleName.Admin, RoleName.User)
  findAll(@Query() query: TenantSearchQueryDto): Promise<any[]> {
    const { skip, take } = getPaginationRequestParams(query);
    return this.tenantsService.findAll({ skip, take });
  }

  @Delete(':id')
  @Roles(RoleName.Superuser)
  deleteTenant(@Param('id') id: string) {
    return this.tenantsService.deleteTenant(id);
  }

  @Get('subscription-expiry')
  @Roles(RoleName.Superuser, RoleName.UserAdmin, RoleName.Admin, RoleName.User)
  getSubscriptionExpiry() {
    return this.tenantsService.subscriptionExpiry();
  }

  @Patch('start-stop/:tenantId')
  @Roles(RoleName.Superuser)
  async startStopTenant(@Param('tenantId') tenantId: string) {
    await this.tenantsService.startStopTenant(tenantId);
  }
}
