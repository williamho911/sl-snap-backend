import {Injectable, NotFoundException} from '@nestjs/common';
import { getPublicConnection } from '../../tenancy/tenancy.utils';
import { ContextProvider } from '../../../providers/context.provider';
import { Subscription, Tenant } from '../../public/tenants/tenant.entity';
import { SubscriptionPlan } from '../../public/subscription/subscription-plan.entity';
import { tenantCMRS } from '../../../common/constants';
import {CustomFieldEntity} from "../../public/custom-fields/custom-field.entity";
import {CustomFieldCreateDto} from "../custom-field/dto/CustomFieldCreate.dto";
import {CustomFieldEditDto} from "../custom-field/dto/CustomFieldEdit.dto";

@Injectable()
export class ProxyService {
  constructor() {}

  async getAllTenants() {
    const conn = await getPublicConnection();
    const tenantRepository = conn.getRepository(Tenant);
    return tenantRepository.find();
  }

  async getPaginatedCustomFields(params: { skip: number; take: number }) {
    const { skip, take } = params;
    const conn = await getPublicConnection();
    const customFieldRepository = conn.getRepository(CustomFieldEntity);

    const [items, count] = await customFieldRepository
      .createQueryBuilder('customField')
      .orderBy('customField.createdAt', 'DESC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return { items, count };
  }

  async createCustomField(model: CustomFieldCreateDto) {
    const { name, description } = model;

    const conn = await getPublicConnection();
    const customFieldRepository = conn.getRepository(CustomFieldEntity);
    await customFieldRepository.save(
      customFieldRepository.create({
        name,
        identifier: name.replace(/ /g, '_').toLowerCase(),
        description,
      }),
    );
  }

  async updateCustomField(model: CustomFieldEditDto): Promise<CustomFieldEntity> {
    const { id, name, description } = model;

    if (!name?.trim()) {
      throw new Error('Name is required and cannot be empty');
    }

    const conn = await getPublicConnection();
    const customFieldRepository = conn.getRepository(CustomFieldEntity);
    
    const updateData: Partial<CustomFieldEntity> = {
      name: name.trim(),
      identifier: name.trim().replace(/ /g, '_').toLowerCase(),
    };

    if (description !== undefined) {
      updateData.description = description.trim();
    }

    const updateResult = await customFieldRepository.update({ id }, updateData);

    if (updateResult.affected === 0) {
      throw new NotFoundException(`Custom field with ID ${id} not found`);
    }

    const updatedField = await customFieldRepository.findOne({ where: { id } });
    if (!updatedField) {
      throw new Error('Failed to retrieve updated custom field');
    }

    return updatedField;
  }

  async getTenantsWithSubscription(skip: number, take: number) {
    const conn = await getPublicConnection();
    const tenantRepository = conn.getRepository(Tenant);

    const getStatus = (subscriptions: Subscription[]) => {
      const currentSubscription = subscriptions[0];
      const currentDate = new Date();
      if (currentSubscription) {
        // Calculate the difference in milliseconds
        const differenceInMs =
          currentSubscription.endDate.getTime() - currentDate.getTime();

        // Convert milliseconds to days
        const differenceInDays = Math.ceil(
          differenceInMs / (1000 * 60 * 60 * 24),
        );
        if (
          differenceInDays <= 30 &&
          currentSubscription.endDate > new Date()
        ) {
          return 'Expiring Soon';
        }

        return currentSubscription.endDate < new Date() ? 'Expired' : 'Active';
      }

      return 'Expired';
    };

    return tenantRepository
      .createQueryBuilder('tenant')
      .leftJoinAndSelect(
        'tenant.subscriptions',
        'subscription',
        'subscription.isActive = true',
      )
      .leftJoinAndSelect('subscription.subscriptionPlan', 'subscriptionPlan')
      .orderBy('subscription.createdAt', 'DESC')
      .where('tenant.slug NOT IN (:...excludedSlugs)', {
        excludedSlugs: [tenantCMRS],
      })
      .skip(skip)
      .take(take)
      .getMany()
      .then((tenants) =>
        tenants.map((tenant) => ({
          id: tenant.id,
          isActive: tenant.isActive,
          name: tenant.name,
          slug: tenant.slug,
          status: tenant.isActive ? getStatus(tenant.subscriptions) : 'Stopped',
          plan:
            tenant.subscriptions.length > 0
              ? tenant.subscriptions[0]?.subscriptionPlan
              : null,
          subscriptionStartDate:
            tenant.subscriptions.length > 0
              ? tenant.subscriptions[0]?.startDate || ' '
              : ' ',
          subscriptionEndDate:
            tenant.subscriptions.length > 0
              ? tenant.subscriptions[0]?.endDate || ' '
              : ' ',
        })),
      );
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
