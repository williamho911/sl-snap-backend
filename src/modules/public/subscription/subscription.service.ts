import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { SubscriptionPlan } from './subscription-plan.entity';
import { CreatePlanDto } from './dto/CreatePlan.dto';
import { Module, Subscription } from '../tenants/tenant.entity';
import { RenewSubscriptionDto } from './dto/RenewSubscriptionDto';

@Injectable()
export class SubscriptionPlanService {
  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
    @InjectRepository(Module)
    private readonly moduleRepository: Repository<Module>,
  ) {}

  async plans(): Promise<SubscriptionPlan[]> {
    return this.planRepository.find();
  }

  async createPlan(payload: CreatePlanDto) {
    const subscriptionPlan = new SubscriptionPlan();
    subscriptionPlan.name = payload.name;
    subscriptionPlan.price = payload.price;
    subscriptionPlan.duration = payload.duration;
    subscriptionPlan.maxUsers = payload.maxUsers;
    subscriptionPlan.maxUserAdmins = payload.maxUserAdmins;
    subscriptionPlan.amaQuota = payload.amaQuota;
    subscriptionPlan.modules = await this.moduleRepository.find({
      where: {
        identifier: In(payload.modules),
      },
    });

    return this.planRepository.save(subscriptionPlan);
  }

  async paginatedPlans(params: { skip: number; take: number }) {
    const { skip, take } = params;

    return (
      await this.planRepository.find({
        skip,
        take,
      })
    ).map((item) => {
      return {
        id: item.id,
        name: item.name,
        duration: item.duration,
        maxUsers: item.maxUsers,
        maxAdmins: item.maxUserAdmins,
        amaQuota: item.amaQuota,
      };
    });
  }

  async renewSubscription(payload: RenewSubscriptionDto) {
    const subscriptionPlan = await this.planRepository.findOne({
      where: { id: payload.plan },
    });
    const currentSubscription = await this.subscriptionRepository.findOne({
      where: {
        tenantId: payload.tenantId,
      },
      order: {
        createdAt: 'DESC',
      },
    });
    if (subscriptionPlan && currentSubscription) {
      const createSubscription = new Subscription();
      createSubscription.subscriptionPlanId = payload.plan;
      createSubscription.discountPercentage = payload.discount;
      createSubscription.tenantId = payload.tenantId;
      createSubscription.originalPrice = subscriptionPlan.price;
      const discountAmount =
        (subscriptionPlan.price * (payload.discount || 0)) / 100;
      createSubscription.finalPrice = subscriptionPlan.price - discountAmount;
      createSubscription.notes = payload.notes;
      this.setSubscriptionPeriod(
        createSubscription,
        currentSubscription,
        payload,
        subscriptionPlan.duration,
      );

      await this.subscriptionRepository.save(createSubscription);
    }
  }

  async getSubscriptionHistory(params: {
    skip: number;
    take: number;
    tenantId: string;
  }) {
    const { skip, take, tenantId } = params;
    const [items, count] = await this.subscriptionRepository
      .createQueryBuilder('subscription')
      .leftJoinAndSelect('subscription.subscriptionPlan', 'subscriptionPlan')
      .where('subscription.tenantId = :tenantId', {
        tenantId,
      })
      .orderBy('subscription.createdAt', 'DESC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return { items, count };
  }

  private setSubscriptionPeriod(
    subscription: Subscription,
    currentSubscription: Subscription,
    payload: RenewSubscriptionDto,
    period: number,
  ) {
    const currentDate = new Date();
    const differenceInMs =
      currentSubscription.endDate.getTime() - currentDate.getTime();
    const differenceInDays = Math.ceil(differenceInMs / (1000 * 60 * 60 * 24));

    if (currentSubscription.endDate >= new Date()) {
      subscription.startDate = new Date();
      subscription.endDate = new Date(subscription.startDate);
      subscription.endDate.setMonth(subscription.startDate.getMonth() + period);
      subscription.endDate.setDate(
        subscription.endDate.getDate() + differenceInDays,
      );
    } else {
      subscription.startDate = new Date(payload.startDate);
      subscription.endDate = new Date(
        payload.startDate.setMonth(payload.startDate.getMonth() + period),
      );
      console.log('start date', subscription.startDate);
      console.log('end date', subscription.endDate);
    }
  }
}
