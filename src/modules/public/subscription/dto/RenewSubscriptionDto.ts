import { IsDate, IsNotEmpty, IsNumber, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class RenewSubscriptionDto {
  @IsString()
  @Type(() => String)
  @ApiProperty()
  plan!: string;

  @IsString()
  @Type(() => String)
  @ApiProperty()
  tenantId!: string;

  @IsString()
  @Type(() => String)
  @ApiProperty()
  notes!: string;

  @IsNumber()
  @ApiProperty()
  discount!: number;

  @IsDate()
  @IsNotEmpty()
  @Type(() => Date)
  @ApiProperty()
  startDate: Date;
}
