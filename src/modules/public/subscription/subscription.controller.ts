import { Controller, Get } from '@nestjs/common';
import { SubscriptionPlanService } from './subscription.service';
import { SubscriptionPlan } from './subscription-plan.entity';
import { Public } from '../../../common/decorators/public.decorator';

@Controller('subscriptions')
export class SubscriptionsController {
  constructor(
    private readonly subscriptionPlanService: SubscriptionPlanService,
  ) {}

  @Public()
  @Get('plans')
  plans(): Promise<SubscriptionPlan[]> {
    return this.subscriptionPlanService.plans();
  }
}
