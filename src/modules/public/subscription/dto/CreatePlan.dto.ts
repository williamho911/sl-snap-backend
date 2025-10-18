import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePlanDto {
  name!: string;

  @IsInt()
  @Type(() => Number)
  @ApiProperty()
  duration!: number;

  @IsInt()
  @Type(() => Number)
  @ApiProperty()
  price!: number;

  @IsInt()
  @Type(() => Number)
  @ApiProperty()
  maxUsers!: number;

  @IsInt()
  @Type(() => Number)
  @ApiProperty()
  maxUserAdmins!: number;

  @IsInt()
  @Type(() => Number)
  @ApiProperty()
  amaQuota!: number;

  @IsArray()
  @ApiProperty()
  modules: string[];
}
