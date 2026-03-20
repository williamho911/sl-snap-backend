import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { SubscriptionPlanService } from './subscription.service';
import { SubscriptionPlan } from './subscription-plan.entity';
import { Public } from '../../../common/decorators/public.decorator';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from '../../tenant/user/users.constant';
import { getPaginationRequestParams } from '../../../common/dto/BaseQuery.dto';
import { PlanSearchQueryDto } from './dto/PlanSearchQuery.dto';
import { CreatePlanDto } from './dto/CreatePlan.dto';
import { UpdatePlanDto } from './dto/UpdatePlan.dto';
import { AdjustSubscriptionDto } from './dto/AdjustSubscription.dto';
import { RenewSubscriptionDto } from './dto/RenewSubscriptionDto';
import { GetSubscriptionHistoryDto } from './dto/GetSubscriptionHistory.dto';

@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptionService: SubscriptionPlanService) {}

  @Public()
  @Get('plans')
  plans(): Promise<SubscriptionPlan[]> {
    return this.subscriptionService.plans();
  }

  @Get('paginated-plans')
  @Roles(RoleName.Superuser)
  findAll(@Query() query: PlanSearchQueryDto): Promise<any[]> {
    const { skip, take } = getPaginationRequestParams(query);
    return this.subscriptionService.paginatedPlans({ skip, take });
  }

  @Post('')
  @Roles(RoleName.Superuser)
  create(@Body() payload: CreatePlanDto) {
    return this.subscriptionService.createPlan(payload);
  }

  @Patch('adjust/:id')
  @Roles(RoleName.Superuser)
  adjust(@Param('id') id: string, @Body() payload: AdjustSubscriptionDto) {
    return this.subscriptionService.adjustSubscription(id, payload);
  }

  @Patch(':id')
  @Roles(RoleName.Superuser)
  update(@Param('id') id: string, @Body() payload: UpdatePlanDto) {
    return this.subscriptionService.updatePlan(id, payload);
  }

  @Post('renew')
  @Roles(RoleName.Superuser)
  renewSubscription(@Body() payload: RenewSubscriptionDto) {
    console.log('renew payload', payload);
    return this.subscriptionService.renewSubscription(payload);
  }

  @Get(':tenantId/history')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  getSubscriptionHistory(
    @Query() query: GetSubscriptionHistoryDto,
    @Param('tenantId') tenantId: string,
  ) {
    const { skip, take } = getPaginationRequestParams(query);
    return this.subscriptionService.getSubscriptionHistory({
      skip,
      take,
      tenantId,
    });
  }
}
