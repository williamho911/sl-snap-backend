import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt, IsNumber, IsOptional, Min } from 'class-validator';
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
  @IsInt()
  @Min(0)
  @Type(() => Number)
  @ApiProperty({ required: false })
  creditQuota?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  @ApiProperty({ required: false })
  outputCost?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  @ApiProperty({ required: false })
  inputCost?: number;

  @IsOptional()
  @IsArray()
  @ApiProperty({ required: false })
  modules?: string[];
}
