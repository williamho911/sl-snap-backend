import { Column, Entity } from 'typeorm';
import { Base } from '../../../../common/entities/abstract.entity';

@Entity({ name: 'custom_fields' })
export class CustomFieldEntity extends Base {
  @Column({ nullable: false })
  name!: string;

  @Column({ nullable: false })
  identifier!: string;

  @Column({ nullable: false })
  description!: string;
}
