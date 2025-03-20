import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { SubscriptionPlanService } from './subscription.service';
import { SubscriptionPlan } from './subscription-plan.entity';
import { Public } from '../../../common/decorators/public.decorator';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../../tenant/user/users.constant';
import { getPaginationRequestParams } from '../../../common/dto/BaseQuery.dto';
import { PlanSearchQueryDto } from './dto/PlanSearchQuery.dto';
import { CreatePlanDto } from './dto/CreatePlan.dto';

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

  @Get('paginated-plans')
  @Roles(RoleName.Superuser)
  findAll(@Query() query: PlanSearchQueryDto): Promise<any[]> {
    const { skip, take } = getPaginationRequestParams(query);
    return this.subscriptionPlanService.paginatedPlans({ skip, take });
  }

  @Post('')
  @Roles(RoleName.Superuser)
  create(@Body() payload: CreatePlanDto) {
    console.log(payload, 'CCCC');
    return this.subscriptionPlanService.createPlan(payload);
  }
}
