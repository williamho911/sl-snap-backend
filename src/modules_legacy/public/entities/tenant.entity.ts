import { Column, Entity } from 'typeorm';

import { AbstractEntity } from './abstract.entity.ts';

@Entity({ schema: 'public', name: 'tenants' })
export class Tenant extends AbstractEntity {
  @Column({ unique: true })
  name!: string;

  @Column()
  schema!: string;
}
