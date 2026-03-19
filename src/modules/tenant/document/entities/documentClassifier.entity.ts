import { Column, Entity, OneToOne, ManyToOne, JoinColumn } from 'typeorm';
import { Base } from '../../../../common/entities/abstract.entity';
import { ApiProperty } from '@nestjs/swagger';
import { DocumentEntity } from './document.entity';
import { ClassifierTemplateEntity } from './classifierTemplate.entity';

@Entity({ name: 'document_classifiers' })
export class DocumentClassifierEntity extends Base {
  @ApiProperty({
    description: 'Dataset identifier for the classifier',
    example: 'customer_feedback_v1',
  })
  @Column({ name: 'dataset_identifier' })
  datasetIdentifier: string;

  @ApiProperty({
    description: 'Prompt text for sentiment classification',
    example:
      'Classify the following text sentiment as positive, negative, or neutral:',
  })
  @Column({ type: 'text', name: 'sentiment_prompt' })
  sentimentPrompt: string;

  @ApiProperty({
    description: 'Prompt text for category classification',
    example:
      'Classify the following text into one of these categories: support, sales, billing:',
  })
  @Column({ type: 'text', name: 'category_prompt' })
  categoryPrompt: string;

  @ApiProperty({
    description: 'Prompt text for product classification',
    example: 'Identify the product mentioned in the following text:',
  })
  @Column({ type: 'text', name: 'product_prompt' })
  productPrompt: string;

  @ApiProperty({
    description: 'Document key reference',
    example: 'doc_12345_abcdef',
  })
  @Column({ name: 'document_key' })
  documentKey: string;

  @ApiProperty({
    description:
      'Task ID from external classifier service for tracking job progress',
    example: 'task_12345abcdef',
    required: false,
  })
  @Column({ name: 'task_id', nullable: true })
  taskId?: string;

  @ApiProperty({
    description: 'LLM model used for classification',
    example: 'gemini/gemini-2.5-flash',
    required: false,
  })
  @Column({ name: 'llm_model', nullable: true })
  llmModel?: string;

  // Foreign key to classifier template
  @ApiProperty({
    description: 'Reference to the classifier template used',
    required: false,
  })
  @Column({ name: 'classifier_template_id', nullable: true })
  classifierTemplateId?: string;

  @ManyToOne(() => ClassifierTemplateEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'classifier_template_id' })
  classifierTemplate?: ClassifierTemplateEntity;

  @ApiProperty({
    description: 'Target dataset ID when appending to an existing dataset',
    required: false,
  })
  @Column({ name: 'target_dataset_id', nullable: true })
  targetDatasetId?: string;

  // Foreign key to document
  @ApiProperty({
    description: 'Reference to the associated document',
  })
  @Column({ name: 'document_id' })
  documentId: string;

  // One-to-one relationship with Document
  @OneToOne(() => DocumentEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'document_id' })
  document: DocumentEntity;
}
