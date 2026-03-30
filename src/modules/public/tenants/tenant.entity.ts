import { Column, Entity, ManyToMany, ManyToOne, OneToMany } from 'typeorm';
import { Base } from '../../../common/entities/abstract.entity';

// Forward declaration to avoid circular imports
interface ISubscriptionPlan {
  id: string;
  name: string;
  maxUserAdmins: number;
  maxUsers: number;
  duration: number;
  price: number;
  amaQuota: number;
  creditQuota: number;
  outputCost: number;
  inputCost: number;
  modules: IModule[];
}

interface IModule {
  id: string;
  name: string;
  identifier: string;
  description: string;
  subscriptionPlans: ISubscriptionPlan[];
}

interface ISubscription {
  id: string;
  subscriptionPlanId: string;
  subscriptionPlan: ISubscriptionPlan;
  originalPrice: number;
  discountPercentage: number;
  finalPrice: number;
  startDate: Date;
  endDate: Date;
  tenantId: string;
  tenant: ITenant;
  notes: string;
  amaQuota: number;
  creditQuota: number;
  outputCost: number;
  inputCost: number;
}

interface ITenant {
  id: string;
  name: string;
  slug: string;
  subscriptions: ISubscription[];
}

@Entity({ name: 'tenants' })
export class Tenant extends Base {
  @Column({ type: 'varchar', length: 100, unique: true, nullable: false })
  name!: string;

  @Column({ type: 'varchar', length: 100, unique: true, nullable: false })
  slug!: string;

  @OneToMany(() => Subscription, (subscription) => subscription.tenant)
  subscriptions: ISubscription[];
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
    'SubscriptionPlan',
    (subscriptionPlan: ISubscriptionPlan) => subscriptionPlan.modules,
  )
  subscriptionPlans: ISubscriptionPlan[];
}

@Entity({ name: 'subscriptions' })
export class Subscription extends Base {
  @Column()
  subscriptionPlanId!: string;

  @ManyToOne('SubscriptionPlan', {
    nullable: false,
    eager: true,
  })
  subscriptionPlan!: ISubscriptionPlan;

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
  tenant!: ITenant;

  @Column({ type: 'varchar', length: 300, nullable: true })
  notes: string;

  @Column({ default: 0 })
  amaQuota!: number;

  @Column({ default: 0 })
  creditQuota!: number;

  @Column({ default: 0 })
  outputCost!: number;

  @Column({ default: 0 })
  inputCost!: number;

  @Column({ type: 'bigint', default: 0 })
  totalInputTokens!: string;

  @Column({ type: 'bigint', default: 0 })
  totalOutputTokens!: string;

  @Column({ type: 'bigint', default: 0 })
  classifierInputTokens!: string;

  @Column({ type: 'bigint', default: 0 })
  classifierOutputTokens!: string;
}
