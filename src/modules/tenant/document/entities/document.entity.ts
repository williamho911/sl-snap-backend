import { Column, Entity, OneToOne, ManyToOne, JoinColumn } from 'typeorm';
import { Base } from '../../../../common/entities/abstract.entity';
import { ApiProperty } from '@nestjs/swagger';
import { DocumentStatusEnum } from './documentField.entity';
import type { ClassificationSchemaEntity } from '../../classification-schema/entities/classification-schema.entity';
import type { DocumentClassifierEntity } from './documentClassifier.entity';

@Entity({ name: 'documents' })
export class DocumentEntity extends Base {
  @ApiProperty()
  @Column()
  name: string;

  @ApiProperty()
  @Column()
  url: string;

  @ApiProperty()
  @Column({ unique: true })
  key: string;

  @ApiProperty({
    example: 'image/jpeg',
  })
  @Column({ nullable: true })
  mime: string;

  @ApiProperty()
  @Column({ default: 0 })
  totalCount: number;

  @ApiProperty()
  @Column({ default: 0 })
  validCount: number;

  @ApiProperty()
  @Column({ default: 0 })
  inValidCount: number;

  @ApiProperty()
  @Column({ nullable: true })
  userId: string;

  @Column({
    type: 'enum',
    enum: DocumentStatusEnum,
    default: DocumentStatusEnum.PENDING,
    nullable: false,
  })
  status: DocumentStatusEnum;

  @Column({
    nullable: true,
  })
  documentFieldId?: string;

  // Classification Schema Association
  @ApiProperty()
  @Column({ nullable: true, name: 'classification_schema_id' })
  classificationSchemaId?: string;

  @ManyToOne('ClassificationSchemaEntity', { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'classification_schema_id' })
  classificationSchema?: ClassificationSchemaEntity;

  // Column mapping for data harmonization
  @ApiProperty({
    description:
      'Column mapping configuration (e.g., {"uid": "ID", "comment_message": "Text"})',
  })
  @Column({ type: 'jsonb', nullable: true, name: 'column_mapping' })
  columnMapping?: Record<string, string | null>;

  // Approval/rejection fields
  @ApiProperty({ description: 'Reason for rejection', required: false })
  @Column({ type: 'text', nullable: true, name: 'rejection_reason' })
  rejectionReason: string | null;

  @ApiProperty({ description: 'User ID of the reviewer', required: false })
  @Column({ nullable: true, name: 'reviewed_by' })
  reviewedBy?: string;

  @ApiProperty({ description: 'Timestamp of the review', required: false })
  @Column({ type: 'timestamp', nullable: true, name: 'reviewed_at' })
  reviewedAt?: Date;

  // Reverse relation to document classifier
  @OneToOne('DocumentClassifierEntity', 'document')
  classifier?: DocumentClassifierEntity;
}

@Entity({ name: 'document_fields' })
export class DocumentFieldEntity extends Base {
  @Column({ type: 'jsonb', nullable: true })
  fields: Record<string, any>;

  @OneToOne(() => DocumentEntity)
  document: DocumentEntity;

  @Column()
  documentId!: string; // foreign key to 'document.id'
}
