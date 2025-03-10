import { Injectable } from '@nestjs/common';
import { getPublicConnection } from '../../tenancy/tenancy.utils';
import { ContextProvider } from '../../../providers/context.provider';
import { Subscription, Tenant } from '../../public/tenants/tenant.entity';
import { SubscriptionPlan } from '../../public/subscription/subscription-plan.entity';

@Injectable()
export class ProxyService {
  constructor() {}

  async getAllTenants() {
    const conn = await getPublicConnection();
    const tenantRepository = conn.getRepository(Tenant);
    return tenantRepository.find();
  }

  async getTenant(slug: string) {
    const conn = await getPublicConnection();
    const tenantRepository = conn.getRepository(Tenant);
    return tenantRepository.findOne({ where: { slug } });
  }

  async getCurrentTenantSubscription(): Promise<SubscriptionPlan | null> {
    const conn = await getPublicConnection();

    const tenantRepository = conn.getRepository(Tenant);
    const subscriptionRepository = conn.getRepository(Subscription);

    const tenant = await tenantRepository.findOne({
      where: { slug: ContextProvider.getTenantNameSpace() },
    });
    if (tenant) {
      const tenantSubscriptions = await subscriptionRepository.findOne({
        where: {
          tenantId: tenant.id,
        },
        relations: ['subscriptionPlan'],
        order: {
          createdAt: 'DESC',
        },
      });

      if (tenantSubscriptions) {
        return tenantSubscriptions.subscriptionPlan;
      }
    }

    return null;
  }
}
