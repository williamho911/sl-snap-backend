import { Check, Column, Entity, Index } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Base } from '../../../../common/entities/abstract.entity';
import {
  EMAIL_PATTERN,
  passwordSaltRounds,
} from '../../../../common/constants';
import { RoleName } from '../users.constant';

@Entity({ name: 'users' })
export class User extends Base {
  @Column({ type: 'varchar', length: 100, nullable: true })
  name?: string;

  @Column({ type: 'citext', nullable: false })
  @Index('email_unique_index', { unique: true, where: 'email IS NOT NULL' })
  @Check('email_check', `email ~* '${EMAIL_PATTERN}'`)
  email!: string;

  @Column({ nullable: true })
  hashedPassword!: string;

  @Column({ nullable: true })
  passwordExpireDate?: Date;

  @Column({ default: false })
  isEmailConfirmed!: boolean;

  @Column({
    type: 'simple-enum',
    enum: RoleName,
    default: RoleName.User,
  })
  role!: RoleName;

  async setPassword(password: string): Promise<void> {
    this.hashedPassword = await bcrypt.hash(password, passwordSaltRounds);
  }

  validatePassword(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.hashedPassword);
  }
}
