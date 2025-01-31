import { Body, Controller, Get, Post } from '@nestjs/common';

import { CreateTenantDto } from './dto/create-tenant.dto';
import { Tenant } from './tenant.entity';
import { TenantsService } from './tenants.service';
import { Public } from '../../../common/decorators/public.decorator';

@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  create(@Body() createTenantDto: CreateTenantDto): Promise<Tenant> {
    return this.tenantsService.create(createTenantDto);
  }

  @Get()
  @Public()
  findAll(): Promise<Tenant[]> {
    return this.tenantsService.findAll();
  }
}
