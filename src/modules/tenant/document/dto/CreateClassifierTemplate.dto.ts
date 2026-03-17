import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsArray,
  IsOptional,
  IsBoolean,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ClassifierConfigDto {
  @ApiProperty({
    description: 'Name of the classifier item',
    example: 'Positive',
  })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Description of the classifier item',
    example: 'Positive sentiment expressions and feedback',
  })
  @IsNotEmpty()
  @IsString()
  description: string;
}

export class CreateClassifierTemplateDto {
  @ApiProperty({
    description: 'Template name for the classifier configuration',
    example: 'Banking Customer Feedback Classifier',
  })
  @IsNotEmpty()
  @IsString()
  templateName: string;

  @ApiProperty({
    description: 'Optional description of the template',
    example:
      'Classifier template for analyzing customer feedback in banking domain',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Sentiment classification configuration',
    type: [ClassifierConfigDto],
    example: [
      { name: 'Positive', description: 'Positive sentiment expressions' },
      { name: 'Negative', description: 'Negative sentiment expressions' },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClassifierConfigDto)
  sentimentConfig: ClassifierConfigDto[];

  @ApiProperty({
    description: 'Category classification configuration',
    type: [ClassifierConfigDto],
    example: [
      {
        name: 'Product Related',
        description: 'Discussions about bank products',
      },
      { name: 'Customer Service', description: 'Customer service feedback' },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClassifierConfigDto)
  categoryConfig: ClassifierConfigDto[];

  @ApiProperty({
    description: 'Product classification configuration',
    type: [ClassifierConfigDto],
    example: [
      { name: 'Credit Card', description: 'Credit card related discussions' },
      { name: 'Loans', description: 'Loan product discussions' },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ClassifierConfigDto)
  productConfig: ClassifierConfigDto[];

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
    default: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;
}
