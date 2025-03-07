import { Body, Controller, Get, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { ApiOkResponse } from '@nestjs/swagger';
import { ActiveUser } from '../../../common/decorators/active-user.decorator';
import { UserInviteDto } from './dto/invite-user.dto';
import { UserEmailExistException } from './users.error';
import { User, UserTenant } from './entities/user-otp.entity';

@Controller('user')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async findAll(): Promise<User[]> {
    return await this.usersService.getAllUsers();
  }

  @Get('/user-tenants')
  userTenants(@ActiveUser() activeUser: any): Promise<UserTenant[]> {
    console.log(activeUser);
    return this.usersService.getUserTenants(activeUser);
  }

  @Get('/me')
  @ApiOkResponse({ description: 'Current user was successfully retrieved' })
  currentUser(@ActiveUser('id') userId: string): Promise<User> {
    return this.usersService.findOneByIdOrFail(userId);
  }

  @Post('invite')
  async createUserInvite(@Body() payload: UserInviteDto) {
    const { email } = payload;
    const user = await this.usersService.findOneByEmail(email);
    if (user) {
      throw new UserEmailExistException();
    }
    return this.usersService.createUserInvite(payload);
  }
}
