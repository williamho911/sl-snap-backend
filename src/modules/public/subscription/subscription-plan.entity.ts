import { Column, Entity, JoinTable, ManyToMany } from 'typeorm';
import { Base } from '../../../common/entities/abstract.entity';

// Forward declaration to avoid circular imports
interface IModule {
  id: string;
  name: string;
  identifier: string;
  description: string;
  subscriptionPlans: ISubscriptionPlan[];
}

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

@Entity({ name: 'subscription_plans' })
export class SubscriptionPlan extends Base {
  @Column({ nullable: false, unique: true })
  name!: string;

  @Column({ default: 1 })
  maxUserAdmins!: number;

  @Column({ default: 3 })
  maxUsers!: number;

  @Column({ default: 1 })
  duration!: number; // unit in months

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: false })
  price!: number;

  @Column({ default: 5 })
  amaQuota!: number;

  @Column({ default: 0 })
  creditQuota!: number;

  @Column({ default: 0 })
  outputCost!: number;

  @Column({ default: 0 })
  inputCost!: number;

  @ManyToMany('Module', (module: IModule) => module.subscriptionPlans)
  @JoinTable({
    name: 'subscription_plan_modules',
    joinColumn: { name: 'subscription_plan_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'module_id', referencedColumnName: 'id' },
  })
  modules: IModule[];
}
