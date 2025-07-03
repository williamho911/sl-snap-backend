import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { Base } from '../../../../common/entities/abstract.entity';
import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import type { ClassificationSchemaEntity } from './classification-schema.entity';

@Entity({ name: 'classification_labels' })
export class ClassificationLabelEntity extends Base {
  @ApiProperty()
  @Column()
  name: string;

  @ApiProperty()
  @Column({ type: 'text' })
  definition: string;

  @ApiProperty()
  @Column({ type: 'text', nullable: true })
  keywords: string; // comma-separated string

  @ApiProperty()
  @Column({ default: true })
  status: boolean;

  // Foreign key relationship
  @Column({ name: 'classification_schema_id' })
  classificationSchemaId: string;

  @ManyToOne('ClassificationSchemaEntity', 'labels', {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'classification_schema_id' })
  classificationSchema: ClassificationSchemaEntity;

  // Virtual field for frontend - parsed keywords array
  @Expose()
  get keywordsList(): string[] {
    return this.keywords
      ? this.keywords
          .split(',')
          .map((k) => k.trim())
          .filter((k) => k.length > 0)
      : [];
  }
}
