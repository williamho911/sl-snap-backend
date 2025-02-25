import { Column, Entity } from 'typeorm';

import { Base } from '../../../common/entities/abstract.entity';

@Entity({ name: 'tenants' })
export class Tenant extends Base {
  @Column({ type: 'varchar', length: 100, unique: true, nullable: false })
  name!: string;

  @Column({ type: 'varchar', length: 100, unique: true, nullable: false })
  slug!: string;
}
