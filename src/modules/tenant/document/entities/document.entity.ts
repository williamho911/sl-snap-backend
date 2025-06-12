import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
} from 'typeorm';
import { Base } from '../../../../common/entities/abstract.entity';
import { ApiProperty } from '@nestjs/swagger';
import { User } from '../../user/entities/user-otp.entity';
import { DocumentStatusEnum } from './documentField.entity';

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

  @ManyToOne(() => User, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column()
  @Index()
  userId!: string;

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
