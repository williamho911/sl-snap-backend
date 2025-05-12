import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { Base } from '../../../../common/entities/abstract.entity';
import { User } from '../../user/entities/user-otp.entity';
import { ApiProperty } from '@nestjs/swagger';

@Entity({ name: 'documents' })
export class DocumentEntity extends Base {
  @ApiProperty()
  @Column()
  name: string;

  @ApiProperty()
  @Column()
  url: string;

  @ApiProperty()
  @Column({ unique: true })
  key: string;

  @ApiProperty({
    example: 'image/jpeg',
  })
  @Column({ nullable: true })
  mime: string;

  @ManyToOne(() => User, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column()
  @Index()
  userId!: string;
}
