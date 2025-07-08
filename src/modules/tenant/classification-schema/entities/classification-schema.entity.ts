import { Column, Entity, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { Base } from '../../../../common/entities/abstract.entity';
import type { ClassificationLabelEntity } from './classification-label.entity';

@Entity({ name: 'classification_schemas' })
export class ClassificationSchemaEntity extends Base {
  @Column({ nullable: false, length: 10 })
  abbreviation!: string; // e.g., WO, AO, TS, MR, TO, TF

  @Column({ nullable: false })
  name!: string; // Full name e.g., Welcome Offer, Always On

  @Column({ nullable: false, type: 'text' })
  definition!: string; // Description/definition

  @Column({ nullable: true, type: 'text' })
  examples?: string; // Optional examples or sample keywords

  @Column({ nullable: false, default: true })
  status!: boolean;

  // Tree structure fields
  @Column({ nullable: true, name: 'parent_id' })
  parentId?: string | null;

  @Column({ nullable: false, default: 0 })
  level!: number;

  @Column({ nullable: false, default: 0, name: 'sort_order' })
  sortOrder!: number;

  @Column({ nullable: true, type: 'text' })
  path?: string; // Materialized path like "1/2/3" for easier queries

  // Relationships
  @ManyToOne(() => ClassificationSchemaEntity, (schema) => schema.children, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'parent_id' })
  parent?: ClassificationSchemaEntity;

  @OneToMany(() => ClassificationSchemaEntity, (schema) => schema.parent)
  children?: ClassificationSchemaEntity[];

  @OneToMany('ClassificationLabelEntity', 'classificationSchema')
  labels?: ClassificationLabelEntity[];
}
