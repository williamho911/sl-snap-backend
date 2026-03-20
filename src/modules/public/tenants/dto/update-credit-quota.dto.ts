import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateCreditQuotaDto {
  @IsInt()
  @Min(0)
  @Type(() => Number)
  @ApiProperty()
  inputTokens!: number;

  @IsInt()
  @Min(0)
  @Type(() => Number)
  @ApiProperty()
  outputTokens!: number;
}
