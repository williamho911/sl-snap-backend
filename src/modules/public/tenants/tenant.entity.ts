import { Column, Entity, ManyToMany, ManyToOne, OneToMany } from 'typeorm';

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

@Entity({ name: 'modules' })
export class Module extends Base {
  @Column({ type: 'varchar', length: 100, nullable: false })
  name!: string;

  @Column({ type: 'varchar', length: 100, unique: true, nullable: false })
  identifier!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string;

  @ManyToMany(
    () => SubscriptionPlan,
    (subscriptionPlan) => subscriptionPlan.modules,
  )
  subscriptionPlans: SubscriptionPlan[];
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

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  originalPrice!: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  discountPercentage: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  finalPrice!: number;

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

  @Column({ type: 'varchar', length: 300, nullable: true })
  notes: string;
}
