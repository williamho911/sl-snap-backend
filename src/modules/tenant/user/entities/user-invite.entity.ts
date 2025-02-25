import { Column, Entity, Index, JoinColumn, OneToOne } from 'typeorm';
import { Base } from '../../../../common/entities/abstract.entity';
import { User } from './user-otp.entity';

@Entity({ name: 'user_invites' })
export class UserInvite extends Base {
  @OneToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column()
  @Index()
  userId!: string;

  @Column({ type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ nullable: true })
  token: string;

  @Column({ default: false })
  isUsed!: boolean;

  static createUserInvite(user: User): UserInvite {
    const userInvite = new UserInvite();
    userInvite.user = user;
    userInvite.expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes expiry
    return userInvite;
  }
}
