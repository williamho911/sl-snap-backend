import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';

export class GetClassifierTemplateListDto {
  @ApiProperty({
    description: 'Filter templates by name (partial match)',
    example: 'banking',
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    description: 'Include public templates from other tenants',
    default: false,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  includePublic?: boolean;

  @ApiProperty({
    description: 'Filter by template creator user ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  createdBy?: string;
}
