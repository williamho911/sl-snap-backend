import { Column, Entity } from 'typeorm';
import { Base } from '../../../../common/entities/abstract.entity';
import { ApiProperty } from '@nestjs/swagger';

export interface ClassifierConfig {
  name: string;
  description: string;
  exclusion?: string;
}

export interface PromptConfig {
  introduction?: string;
  exampleInput?: string;
  exampleOutput?: string;
  priority?: string;
}

@Entity({ name: 'classifier_templates' })
export class ClassifierTemplateEntity extends Base {
  @ApiProperty({
    description: 'Template name for the classifier configuration',
    example: 'Banking Customer Feedback Classifier',
  })
  @Column({ name: 'template_name' })
  templateName: string;

  @ApiProperty({
    description: 'Optional description of the template',
    example:
      'Classifier template for analyzing customer feedback in banking domain',
    required: false,
  })
  @Column({ type: 'text', nullable: true })
  description?: string;

  @ApiProperty({
    description: 'Sentiment classification configuration',
    example: [
      { name: 'Positive', description: 'Positive sentiment expressions' },
      { name: 'Negative', description: 'Negative sentiment expressions' },
      { name: 'Neutral', description: 'Neutral sentiment expressions' },
    ],
  })
  @Column({ type: 'json', name: 'sentiment_config' })
  sentimentConfig: ClassifierConfig[];

  @ApiProperty({
    description: 'Category classification configuration',
    example: [
      {
        name: 'Product Related',
        description: 'Discussions about bank products and services',
      },
      {
        name: 'Customer Service',
        description: 'Customer service experience feedback',
      },
    ],
  })
  @Column({ type: 'json', name: 'category_config' })
  categoryConfig: ClassifierConfig[];

  @ApiProperty({
    description: 'Product classification configuration',
    example: [
      { name: 'Credit Card', description: 'Credit card related discussions' },
      { name: 'Loans', description: 'Loan product discussions' },
    ],
  })
  @Column({ type: 'json', name: 'product_config' })
  productConfig: ClassifierConfig[];

  @ApiProperty({
    description: 'Prompt configuration for sentiment classification',
    required: false,
  })
  @Column({ type: 'json', name: 'sentiment_prompt_config', nullable: true })
  sentimentPromptConfig?: PromptConfig;

  @ApiProperty({
    description: 'Prompt configuration for category classification',
    required: false,
  })
  @Column({ type: 'json', name: 'category_prompt_config', nullable: true })
  categoryPromptConfig?: PromptConfig;

  @ApiProperty({
    description: 'Prompt configuration for product classification',
    required: false,
  })
  @Column({ type: 'json', name: 'product_prompt_config', nullable: true })
  productPromptConfig?: PromptConfig;

  @ApiProperty({
    description: 'ID of the user who created this template',
  })
  @Column({ name: 'created_by_user_id' })
  createdByUserId: string;

  @ApiProperty({
    description:
      'Whether this template is public and can be used by all tenants',
    default: false,
  })
  @Column({ name: 'is_public', default: false })
  isPublic: boolean;

  @ApiProperty({
    description: 'Tenant ID for multi-tenant support',
    required: false,
  })
  @Column({ name: 'tenant_id', nullable: true })
  tenantId?: string;
}
