import { Column, Entity } from 'typeorm';
import { Base } from '../../../../common/entities/abstract.entity';

export enum DocumentStatusEnum {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

@Entity({ name: 'document_field_values' })
export class DocumentFieldValueEntity extends Base {
  @Column({ type: 'jsonb', nullable: true })
  documentFieldValue: Record<string, any>;

  @Column({
    nullable: false,
  })
  documentFieldId: string;
}
