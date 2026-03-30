import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { getTenantConnection, runMigrationsWithLock } from '../../tenancy/tenancy.utils';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { Subscription, Tenant } from './tenant.entity';
import { SubscriptionPlan } from '../subscription/subscription-plan.entity';
import { ContextProvider } from '../../../providers/context.provider';
import { ProxyService } from '../../tenant/proxy/proxy.service';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Tenant)
    private readonly tenantsRepository: Repository<Tenant>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
    private readonly dataSource: DataSource,
    private readonly proxyService: ProxyService,
  ) {}

  async getTenant(tenantId: string) {
    const tenant = await this.tenantsRepository.findOne({
      where: { slug: ContextProvider.getTenantNameSpace() },
    });
    if (tenant) {
      return tenant;
    }

    throw new NotFoundException(`Tenant: ${tenantId} not found`);
  }

  async create(createTenantDto: CreateTenantDto) {
    await this.dataSource.transaction(async (entityManager) => {
      let tenant = new Tenant();
      tenant.name = createTenantDto.name;
      tenant.slug = createTenantDto.name.replace(/ /g, '_').toLowerCase();
      tenant = await entityManager.save(Tenant, tenant);

      const subscriptionPlan = await entityManager.findOne(SubscriptionPlan, {
        where: {
          id: createTenantDto.plan,
        },
      });

      if (subscriptionPlan) {
        const { duration } = subscriptionPlan;
        const createSubscription = new Subscription();
        createSubscription.tenant = tenant;
        createSubscription.startDate = createTenantDto.startDate;
        createSubscription.originalPrice = subscriptionPlan.price;
        createSubscription.discountPercentage = createTenantDto.discount;
        const discountAmount =
          (subscriptionPlan.price * (createTenantDto.discount || 0)) / 100;
        createSubscription.finalPrice = subscriptionPlan.price - discountAmount;
        const startDate = new Date(createTenantDto.startDate);
        createSubscription.endDate = new Date(
          startDate.setMonth(startDate.getMonth() + duration),
        );
        createSubscription.subscriptionPlanId = createTenantDto.plan;

        // Assign ama quota
        createSubscription.amaQuota = subscriptionPlan.amaQuota;
        // Assign credit quota from plan
        createSubscription.creditQuota = subscriptionPlan.creditQuota;
        // Assign token costs from plan
        createSubscription.outputCost = subscriptionPlan.outputCost;
        createSubscription.inputCost = subscriptionPlan.inputCost;
        await entityManager.save(Subscription, createSubscription);
      }

      // Create a new schema for the tenant
      const schemaName = `tenant_${tenant.slug}`;
      await this.dataSource.query(
        `CREATE SCHEMA IF NOT EXISTS "${schemaName}"`,
      );

      // Initialize the tenant connection and run migrations with locking
      const tenantedConnection = await getTenantConnection(tenant.slug);
      await runMigrationsWithLock(tenantedConnection, `tenant_${tenant.slug}`);
      await tenantedConnection.destroy();
    });
  }

  async findAll(params: {
    skip: number;
    take: number;
  }): Promise<{ id: string }[]> {
    const { skip, take } = params;
    return this.proxyService.getTenantsWithSubscription(skip, take);
  }

  async deleteTenant(id: string) {
    const tenant = await this.tenantsRepository.findOne({ where: { id } });
    if (tenant && tenant.slug !== 'cmrs')
      await this.tenantsRepository.softDelete({ id });
  }

  async getTenantQuota(tenantId: string) {
    const tenant = await this.getTenant(tenantId);
    return this.proxyService.getTenantQuota(tenant.id);
  }

  async updateTenantQuota(tenantId: string) {
    const tenant = await this.getTenant(tenantId);
    return this.proxyService.updateTenantQuota(tenant.id);
  }

  async getTenantCreditQuota(tenantId: string) {
    const tenant = await this.getTenant(tenantId);
    return this.proxyService.getTenantCreditQuota(tenant.id);
  }

  async updateTenantCreditQuota(
    tenantId: string,
    inputTokens: number,
    outputTokens: number,
  ) {
    const tenant = await this.getTenant(tenantId);
    return this.proxyService.updateTenantCreditQuota(
      tenant.id,
      inputTokens,
      outputTokens,
    );
  }

  async updateClassifierCreditQuota(
    tenantId: string,
    inputTokens: number,
    outputTokens: number,
  ) {
    const tenant = await this.getTenant(tenantId);
    return this.proxyService.updateClassifierCreditQuota(
      tenant.id,
      inputTokens,
      outputTokens,
    );
  }

  async subscriptionExpiry() {
    const tenant = await this.tenantsRepository.findOne({
      where: { slug: ContextProvider.getTenantNameSpace() },
    });
    if (tenant) {
      const tenantSubscriptions = await this.subscriptionRepository.findOne({
        where: {
          tenantId: tenant.id,
        },
        relations: ['subscriptionPlan'],
        order: {
          createdAt: 'DESC',
        },
      });

      if (tenantSubscriptions) {
        return tenantSubscriptions;
      }
    }

    return null;
  }

  async startStopTenant(id: string) {
    const tenant = await this.tenantsRepository.findOne({ where: { id } });
    if (tenant) {
      tenant.isActive = !tenant.isActive;
      await this.tenantsRepository.save(tenant);
    }
  }

  /**
   * Validate tenant by slug (public - no auth required)
   * Returns tenant info if valid and active, null otherwise
   */
  async validateTenantBySlug(slug: string): Promise<{ id: string; name: string; slug: string } | null> {
    const tenant = await this.tenantsRepository.findOne({
      where: { slug, isActive: true },
    });

    if (tenant) {
      return {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
      };
    }

    return null;
  }
}
