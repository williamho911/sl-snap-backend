import { IsNotEmpty, IsString, IsOptional, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateDocumentClassifierDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    description: 'Dataset identifier for the classifier',
    example: 'customer_feedback_v1',
  })
  datasetIdentifier: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Template ID to use for generating prompts (alternative to manual prompts)',
    example: 'template_123456',
    required: false,
  })
  templateId?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Prompt text for sentiment classification',
    example:
      'Classify the following text sentiment as positive, negative, or neutral:',
    required: false,
  })
  sentimentPrompt?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Prompt text for category classification',
    example:
      'Classify the following text into one of these categories: support, sales, billing:',
    required: false,
  })
  categoryPrompt?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Prompt text for product classification',
    example: 'Identify the product mentioned in the following text:',
    required: false,
  })
  productPrompt?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description:
      'Task ID from external classifier service for tracking job progress',
    example: 'task_12345abcdef',
    required: false,
  })
  taskId?: string;

  @IsOptional()
  @IsString()
  @IsIn([
    'gemini/gemini-2.5-flash',
    'gemini/gemini-2.5-flash-lite',
    'gemini/gemini-3-flash-preview',
    'cmrs-classifier',
  ])
  @ApiProperty({
    description: 'LLM model to use for classification (super admin only)',
    example: 'gemini/gemini-2.5-flash',
    required: false,
  })
  llmModel?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    description: 'Target dataset ID for append mode (appends records to existing dataset)',
    example: 'uuid-of-existing-dataset',
    required: false,
  })
  targetDatasetId?: string;
}
