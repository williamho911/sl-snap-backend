import { Body, Controller, Get, Post } from '@nestjs/common';

import { CreateTenantDto } from './dto/create-tenant.dto';
import { Tenant } from './tenant.entity';
import { TenantsService } from './tenants.service';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../../tenant/user/users.constant';

@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  @Roles(RoleName.Superuser)
  create(@Body() createTenantDto: CreateTenantDto): Promise<Tenant> {
    console.log('Creating tenants', createTenantDto);
    return this.tenantsService.create(createTenantDto);
  }

  @Get()
  findAll(): Promise<Tenant[]> {
    return this.tenantsService.findAll();
  }
}
