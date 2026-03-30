import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateCreditQuotaDto } from './dto/update-credit-quota.dto';
import { TenantsService } from './tenants.service';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../../tenant/user/users.constant';
import { TenantSearchQueryDto } from './dto/TenantSearchQuery.dto';
import { getPaginationRequestParams } from '../../../common/dto/BaseQuery.dto';
import { Public } from '../../../common/decorators/public.decorator';

@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  /**
   * Validate tenant by slug (public endpoint - no auth required)
   * Used for subdomain validation before loading the app
   */
  @Get('validate/:slug')
  @Public()
  async validateTenantBySlug(@Param('slug') slug: string) {
    const tenant = await this.tenantsService.validateTenantBySlug(slug);

    if (!tenant) {
      throw new HttpException('Tenant not found', HttpStatus.NOT_FOUND);
    }

    return tenant;
  }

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

  @Get(':tenantId/quota')
  @Roles(RoleName.Superuser, RoleName.UserAdmin, RoleName.Admin, RoleName.User)
  getTenantQuota(@Param('tenantId') tenantId: string) {
    return this.tenantsService.getTenantQuota(tenantId);
  }

  @Patch(':tenantId/quota')
  @Roles(RoleName.Superuser, RoleName.UserAdmin, RoleName.Admin, RoleName.User)
  updateTenantQuota(@Param('tenantId') tenantId: string) {
    return this.tenantsService.updateTenantQuota(tenantId);
  }

  @Get(':tenantId/credit-quota')
  @Roles(RoleName.Superuser, RoleName.UserAdmin, RoleName.Admin, RoleName.User)
  getTenantCreditQuota(@Param('tenantId') tenantId: string) {
    return this.tenantsService.getTenantCreditQuota(tenantId);
  }

  @Patch(':tenantId/credit-quota')
  @Roles(RoleName.Superuser, RoleName.UserAdmin, RoleName.Admin, RoleName.User)
  updateTenantCreditQuota(
    @Param('tenantId') tenantId: string,
    @Body() body: UpdateCreditQuotaDto,
  ) {
    return this.tenantsService.updateTenantCreditQuota(
      tenantId,
      body.inputTokens,
      body.outputTokens,
    );
  }

  @Patch(':tenantId/classifier-credit-quota')
  @Roles(RoleName.Superuser, RoleName.UserAdmin, RoleName.Admin, RoleName.User)
  updateClassifierCreditQuota(
    @Param('tenantId') tenantId: string,
    @Body() body: UpdateCreditQuotaDto,
  ) {
    return this.tenantsService.updateClassifierCreditQuota(
      tenantId,
      body.inputTokens,
      body.outputTokens,
    );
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
