import { Body, Controller, Delete, Get, Patch, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { ApiOkResponse } from '@nestjs/swagger';
import { ActiveUser } from '../../../common/decorators/active-user.decorator';
import { UserInviteDto } from './dto/invite-user.dto';
import {
  ActionNotAllowedException,
  UserEmailExistException,
} from './users.error';
import { User, UserTenant } from './entities/user-otp.entity';
import { RedisService } from '../../../redis/redis.service';
import { Public } from '../../../common/decorators/public.decorator';
import type { ActiveUserDto } from '../../../common/dto/ActiveUser.dto';
import { DeleteUserDto } from './dto/DeleteUser.dto';
import { UpdateUserDto } from './dto/UpdateUser.dto';
import { RoleName } from './users.constant';
import { tenantCMRS } from '../../../common/constants';

@Controller('user')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly redisService: RedisService,
  ) {}

  @Get('ping')
  async redisHealth() {
    await this.redisService.set('ABC', 'value');
    return await this.redisService.get('ABC');
  }

  @Get('redis-health')
  @Public()
  async ping() {
    return await this.redisService.ping('Test redis connection');
  }

  @Get()
  async findAll(): Promise<User[]> {
    return await this.usersService.findAll();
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
  async createUserInvite(
    @Body() payload: UserInviteDto,
    @ActiveUser() activeUser: ActiveUserDto,
  ) {
    const { email } = payload;
    const { role, tenantName } = activeUser;
    if (role === RoleName.Admin && tenantName === tenantCMRS) {
      throw new ActionNotAllowedException();
    }

    const user = await this.usersService.findOneByEmail(email);
    if (user) {
      throw new UserEmailExistException();
    }
    return this.usersService.createUserInvite(payload);
  }

  @Patch()
  async updateUser(@Body() payload: UpdateUserDto) {
    await this.usersService.updateUser(payload);
  }

  @Delete('delete')
  async deleteUser(
    @Body() payload: DeleteUserDto,
    @ActiveUser() activeUser: ActiveUserDto,
  ) {
    await this.usersService.deleteUser(activeUser, payload.id);
  }
}
