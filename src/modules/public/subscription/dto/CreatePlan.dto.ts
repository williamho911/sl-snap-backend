import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt, IsNumber, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePlanDto {
  name!: string;

  @IsInt()
  @Type(() => Number)
  @ApiProperty()
  duration!: number;

  @IsNumber()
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

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @ApiProperty({ required: false })
  amaQuota?: number;

  @IsOptional()
  @IsArray()
  @ApiProperty({ required: false })
  modules?: string[];
}
