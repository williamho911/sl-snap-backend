import { Column, Entity } from 'typeorm';
import { Base } from '../../../../common/entities/abstract.entity';
import { Expose } from 'class-transformer';

@Entity({ name: 'llm_models' })
export class LLMModelEntity extends Base {
  @Expose()
  @Column({ nullable: false })
  name!: string;

  @Expose()
  @Column({ type: 'text', nullable: false })
  description!: string;

  @Expose()
  @Column({ nullable: false })
  provider!: string;

  @Expose()
  @Column({ nullable: false })
  model!: string;

  @Expose()
  @Column({ type: 'boolean', default: false })
  enabled!: boolean;

  @Expose()
  @Column({ nullable: true })
  icon?: string;

  @Expose()
  @Column({ type: 'json', nullable: true })
  capabilities?: string[];

  @Expose()
  @Column({ type: 'json', nullable: true })
  pricing?: {
    inputCost: number;
    outputCost: number;
    currency: string;
  };
}
