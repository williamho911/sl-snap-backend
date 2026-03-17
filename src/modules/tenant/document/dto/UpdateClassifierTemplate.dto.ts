import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsArray,
  IsBoolean,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ClassifierConfigDto } from './CreateClassifierTemplate.dto';

export class UpdateClassifierTemplateDto {
  @ApiProperty({
    description: 'Template name for the classifier configuration',
    example: 'Banking Customer Feedback Classifier v2',
    required: false,
  })
  @IsOptional()
  @IsString()
  templateName?: string;

  @ApiProperty({
    description: 'Optional description of the template',
    example:
      'Updated classifier template for analyzing customer feedback in banking domain',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Sentiment classification configuration',
    type: [ClassifierConfigDto],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClassifierConfigDto)
  sentimentConfig?: ClassifierConfigDto[];

  @ApiProperty({
    description: 'Category classification configuration',
    type: [ClassifierConfigDto],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClassifierConfigDto)
  categoryConfig?: ClassifierConfigDto[];

  @ApiProperty({
    description: 'Product classification configuration',
    type: [ClassifierConfigDto],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClassifierConfigDto)
  productConfig?: ClassifierConfigDto[];

  @ApiProperty({
    description: 'Prompt configuration for sentiment classification',
    required: false,
  })
  @IsOptional()
  sentimentPromptConfig?: {
    introduction?: string;
    exampleInput?: string;
    exampleOutput?: string;
    priority?: string;
  };

  @ApiProperty({
    description: 'Prompt configuration for category classification',
    required: false,
  })
  @IsOptional()
  categoryPromptConfig?: {
    introduction?: string;
    exampleInput?: string;
    exampleOutput?: string;
    priority?: string;
  };

  @ApiProperty({
    description: 'Prompt configuration for product classification',
    required: false,
  })
  @IsOptional()
  productPromptConfig?: {
    introduction?: string;
    exampleInput?: string;
    exampleOutput?: string;
    priority?: string;
  };

  @ApiProperty({
    description: 'Whether this template should be public',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;
}
