import { Column, Entity, ManyToOne, OneToMany } from 'typeorm';

import { Base } from '../../../common/entities/abstract.entity';
import { SubscriptionPlan } from '../subscription/subscription-plan.entity';

@Entity({ name: 'tenants' })
export class Tenant extends Base {
  @Column({ type: 'varchar', length: 100, unique: true, nullable: false })
  name!: string;

  @Column({ type: 'varchar', length: 100, unique: true, nullable: false })
  slug!: string;

  @OneToMany(() => Subscription, (subscription) => subscription.tenant)
  subscriptions: Subscription[];
}

@Entity({ name: 'subscriptions' })
export class Subscription extends Base {
  @Column()
  subscriptionPlanId!: string;

  @ManyToOne(() => SubscriptionPlan, {
    nullable: false,
    eager: true,
  })
  subscriptionPlan!: SubscriptionPlan;

  @Column('timestamptz')
  startDate: Date;

  @Column('timestamptz')
  endDate: Date;

  @Column()
  tenantId: string;

  @ManyToOne(() => Tenant, {
    nullable: false,
    eager: false,
    onDelete: 'RESTRICT',
  })
  tenant!: Tenant;
}
