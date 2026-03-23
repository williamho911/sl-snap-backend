import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { SubscriptionPlan } from './subscription-plan.entity';
import { CreatePlanDto } from './dto/CreatePlan.dto';
import { UpdatePlanDto } from './dto/UpdatePlan.dto';
import { AdjustSubscriptionDto } from './dto/AdjustSubscription.dto';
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
    @InjectDataSource()
    private readonly dataSource: DataSource,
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
    if (payload.amaQuota !== undefined) {
      subscriptionPlan.amaQuota = payload.amaQuota;
    }
    if (payload.creditQuota !== undefined) {
      subscriptionPlan.creditQuota = payload.creditQuota;
    }
    if (payload.outputCost !== undefined) {
      subscriptionPlan.outputCost = payload.outputCost;
    }
    if (payload.inputCost !== undefined) {
      subscriptionPlan.inputCost = payload.inputCost;
    }
    if (payload.modules?.length) {
      subscriptionPlan.modules = await this.moduleRepository.find({
        where: {
          identifier: In(payload.modules),
        },
      });
    }

    return this.planRepository.save(subscriptionPlan);
  }

  async updatePlan(id: string, payload: UpdatePlanDto) {
    const plan = await this.planRepository.findOne({ where: { id } });
    if (!plan) {
      throw new NotFoundException('Subscription plan not found');
    }

    if (payload.name !== undefined) plan.name = payload.name;
    if (payload.price !== undefined) plan.price = payload.price;
    if (payload.duration !== undefined) plan.duration = payload.duration;
    if (payload.maxUsers !== undefined) plan.maxUsers = payload.maxUsers;
    if (payload.maxUserAdmins !== undefined)
      plan.maxUserAdmins = payload.maxUserAdmins;
    if (payload.amaQuota !== undefined) plan.amaQuota = payload.amaQuota;
    if (payload.creditQuota !== undefined) plan.creditQuota = payload.creditQuota;
    if (payload.outputCost !== undefined) plan.outputCost = payload.outputCost;
    if (payload.inputCost !== undefined) plan.inputCost = payload.inputCost;
    if (payload.modules !== undefined) {
      plan.modules = await this.moduleRepository.find({
        where: { identifier: In(payload.modules) },
      });
    }

    return this.planRepository.save(plan);
  }

  async adjustSubscription(id: string, payload: AdjustSubscriptionDto) {
    const subscription = await this.subscriptionRepository.findOne({ where: { id } });
    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    if (payload.amaQuota !== undefined) subscription.amaQuota = payload.amaQuota;
    if (payload.creditQuota !== undefined) subscription.creditQuota = payload.creditQuota;
    if (payload.outputCost !== undefined) subscription.outputCost = payload.outputCost;
    if (payload.inputCost !== undefined) subscription.inputCost = payload.inputCost;

    return this.subscriptionRepository.save(subscription);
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
        price: item.price,
        amaQuota: item.amaQuota,
        creditQuota: item.creditQuota,
        outputCost: item.outputCost,
        inputCost: item.inputCost,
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
        isActive: true,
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
      createSubscription.amaQuota = subscriptionPlan.amaQuota;
      createSubscription.creditQuota = subscriptionPlan.creditQuota;
      createSubscription.outputCost = subscriptionPlan.outputCost;
      createSubscription.inputCost = subscriptionPlan.inputCost;
      createSubscription.notes = payload.notes;
      this.setSubscriptionPeriod(
        createSubscription,
        currentSubscription,
        payload,
        subscriptionPlan.duration,
      );

      // Deactivate previous subscription and save new one atomically
      currentSubscription.isActive = false;
      await this.dataSource.transaction(async (em) => {
        await em.save(currentSubscription);
        await em.save(createSubscription);
      });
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
