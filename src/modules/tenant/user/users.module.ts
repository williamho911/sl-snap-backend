import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { User, UserOTP } from './entities/user-otp.entity';
import { UserInvite } from './entities/user-invite.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserOTP, UserInvite])],
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
