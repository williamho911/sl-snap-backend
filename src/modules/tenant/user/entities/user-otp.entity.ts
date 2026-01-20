import { Base } from '../../../../common/entities/abstract.entity';
import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  Unique,
} from 'typeorm';
import { Exclude, Expose } from 'class-transformer';
import { passwordSaltRounds } from '../../../../common/constants';
import { RoleName } from '../users.constant';
import * as bcrypt from 'bcrypt';
import { OTPExpiredException } from '../users.error';

@Exclude()
@Entity({ name: 'users' })
@Check(`email ~ '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'`)
export class User extends Base {
  @Expose()
  @Column({ type: 'varchar', length: 100, nullable: true })
  name?: string;

  @Expose()
  @Column({ type: 'citext', nullable: false })
  @Index('email_unique_index', { unique: true, where: 'email IS NOT NULL' })
  email!: string;

  @Column({ nullable: true })
  hashedPassword?: string;

  @Column({ nullable: true })
  passwordExpireDate?: Date;

  @Expose()
  @Column({ default: false })
  isEmailConfirmed!: boolean;

  @Expose()
  @Column({ default: false })
  isInternal!: boolean;

  @Expose()
  @Column({
    type: 'simple-enum',
    enum: RoleName,
    default: RoleName.User,
  })
  role!: RoleName;

  @OneToMany(() => UserOTP, (userOtp) => userOtp.user, { cascade: true })
  userOTPs: UserOTP[];

  @Expose()
  @OneToMany(() => UserTenant, (userTenant) => userTenant.user, {
    cascade: true,
  })
  userTenants: UserTenant[];

  async setPassword(password: string): Promise<void> {
    this.hashedPassword = await bcrypt.hash(password, passwordSaltRounds);
  }

  validatePassword(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.hashedPassword || '');
  }
}

@Entity({ name: 'user_otps' })
export class UserOTP extends Base {
  @ManyToOne(() => User, (c) => c.userOTPs, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column()
  @Index()
  userId!: string;

  @Column({ type: 'varchar', length: 6 })
  code!: string;

  @Column({ type: 'varchar', length: 20 })
  type!: 'EMAIL_VERIFICATION' | 'SIGN_IN';

  @Column({ type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ default: false })
  isUsed!: boolean;

  @Column({ type: 'varchar', length: 100, nullable: true })
  metadata?: string;

  static generateCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  static createEmailVerificationOTP(user: User): UserOTP {
    const otp = new UserOTP();
    otp.user = user;
    otp.code = UserOTP.generateCode();
    otp.type = 'EMAIL_VERIFICATION';
    otp.expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes expiry
    return otp;
  }

  static createSignInOTP(user: User): UserOTP {
    const otp = new UserOTP();
    otp.user = user;
    otp.code = UserOTP.generateCode();
    otp.type = 'SIGN_IN';
    otp.expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    return otp;
  }

  isValid(): boolean {
    if (!this.isUsed && this.expiresAt < new Date()) {
      throw new OTPExpiredException();
    }

    return true;
  }

  markAsUsed(): void {
    this.isUsed = true;
  }
}

@Unique(['userId', 'tenantSlug'])
@Entity({ name: 'user_tenants' })
export class UserTenant extends Base {
  @ManyToOne(() => User, (c) => c.userOTPs, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column()
  @Index()
  userId!: string;

  @Column({ type: 'varchar', length: 100 })
  tenantSlug!: string;
}
