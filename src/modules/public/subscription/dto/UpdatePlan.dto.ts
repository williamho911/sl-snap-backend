import { PartialType } from '@nestjs/swagger';
import { CreatePlanDto } from './CreatePlan.dto';

export class UpdatePlanDto extends PartialType(CreatePlanDto) {}
