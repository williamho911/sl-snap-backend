import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Not, Repository } from 'typeorm';

import { getTenantConnection } from '../../tenancy/tenancy.utils';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { Subscription, Tenant } from './tenant.entity';
import { SubscriptionPlan } from '../subscription/subscription-plan.entity';
import { ContextProvider } from '../../../providers/context.provider';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Tenant)
    private readonly tenantsRepository: Repository<Tenant>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
    private readonly dataSource: DataSource,
  ) {}

  async create(createTenantDto: CreateTenantDto) {
    await this.dataSource.transaction(async (entityManager) => {
      let tenant = new Tenant();
      tenant.name = createTenantDto.name;
      tenant.slug = createTenantDto.name.replace(/ /g, '_');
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
        await entityManager.save(Subscription, createSubscription);
      }

      // Create a new schema for the tenant
      const schemaName = `tenant_${tenant.name}`;
      await this.dataSource.query(
        `CREATE SCHEMA IF NOT EXISTS "${schemaName}"`,
      );

      // Initialize the tenant connection and run migrations
      const tenantedConnection = await getTenantConnection(tenant.name);
      await tenantedConnection.runMigrations();
      await tenantedConnection.destroy();
    });
  }

  async findAll(params: {
    skip: number;
    take: number;
  }): Promise<{ id: string; plan: any }[]> {
    const { skip, take } = params;

    return (
      await this.tenantsRepository.find({
        where: {
          slug: Not(In(['cmrs'])),
        },
        relations: ['subscriptions'],
        skip,
        take,
      })
    ).map((item) => {
      return {
        id: item.id,
        name: item.name,
        slug: item.slug,
        plan:
          item.subscriptions.length > 0
            ? item.subscriptions[0]?.subscriptionPlan.name
            : ' ',
        subscriptionEndDate: item.subscriptions[0]?.endDate || ' ',
      };
    });
  }

  async deleteTenant(id: string) {
    const tenant = await this.tenantsRepository.findOne({ where: { id } });
    if (tenant && tenant.slug !== 'cmrs')
      await this.tenantsRepository.softDelete({ id });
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
}
