import { Column, Entity } from 'typeorm';
import { Base } from '../../../common/entities/abstract.entity';

@Entity({ name: 'subscription_plans' })
export class SubscriptionPlan extends Base {
  @Column({ nullable: false, unique: true })
  name!: string;

  @Column({ default: 1 })
  maxUserAdmins?: number;

  @Column({ default: 3 })
  maxUsers?: number;

  @Column({ default: 1 })
  duration!: number; // unit in months

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: false })
  price!: number;
}
