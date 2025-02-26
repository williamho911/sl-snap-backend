import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { SubscriptionPlan } from '../modules/public/subscription/subscription-plan.entity';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class SeedService {
  constructor(
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
  ) {}

  async seedSubscriptionPlans() {
    await this.planRepository.upsert(
      [
        {
          name: 'Basic Plan (6 months)',
          price: 10.5,
        },
        {
          name: 'Basic Plan (8 months)',
          price: 15.5,
        },
        {
          name: 'Premium Plan (12 months)',
          price: 49,
        },
      ],
      {
        conflictPaths: ['name'],
        upsertType: 'on-conflict-do-update',
      },
    );
  }
}
