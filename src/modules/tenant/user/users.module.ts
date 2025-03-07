import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { User, UserOTP } from './entities/user-otp.entity';
import { UserInvite } from './entities/user-invite.entity';
import { ProxyModule } from '../proxy/proxy.module';
import {UsersDebugService} from "./users-debug.service";
import {UsersDebugController} from "./users-debug.controller";

@Module({
  imports: [TypeOrmModule.forFeature([User, UserOTP, UserInvite]), ProxyModule],
  providers: [UsersService, UsersDebugService],
  controllers: [UsersController, UsersDebugController],
  exports: [UsersService, UsersDebugService],
})
export class UsersModule {}
