import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubscriptionPlan } from './subscription-plan.entity';
import {CreatePlanDto} from "./dto/CreatePlan.dto";

@Injectable()
export class SubscriptionPlanService {
  constructor(
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
  ) {}

  async plans(): Promise<SubscriptionPlan[]> {
    return this.planRepository.find();
  }

  async createPlan(payload: CreatePlanDto) {
    const subscriptionPlan = new SubscriptionPlan();
    subscriptionPlan.name = payload.name;
    subscriptionPlan.price = 0;
    subscriptionPlan.duration = payload.duration;
    subscriptionPlan.maxUsers = payload.maxUsers;
    subscriptionPlan.maxUserAdmins = payload.maxAdmins;

    return this.planRepository.save(subscriptionPlan);
  }

  async paginatedPlans(params: {
    skip: number;
    take: number;
  }) {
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
        maxAdmins: item.maxUserAdmins
      };
    });
  }
}
