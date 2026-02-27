import { Body, Controller, Delete, Get, Patch, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { ApiOkResponse } from '@nestjs/swagger';
import { ActiveUser } from '../../../common/decorators/active-user.decorator';
import { UserInviteDto } from './dto/invite-user.dto';
import { User, UserTenant } from './entities/user-otp.entity';
import { RedisService } from '../../../redis/redis.service';
import { Public } from '../../../common/decorators/public.decorator';
import type { ActiveUserDto } from '../../../common/dto/ActiveUser.dto';
import { DeleteUserDto } from './dto/DeleteUser.dto';
import { UpdateUserDto } from './dto/UpdateUser.dto';
import { Roles } from '../../../decorators/roles.decorator';
import { RoleName } from './users.constant';

@Controller('user')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly redisService: RedisService,
  ) {}

  @Get('ping')
  @Roles(RoleName.Superuser)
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
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async findAll(@ActiveUser('role') userRole: string) {
    return await this.usersService.findAll(userRole);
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
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async createUserInvite(
    @Body() payload: UserInviteDto,
    @ActiveUser('role') userRole: string,
  ) {
    // Only superuser can set isInternal — strip it for other roles
    if (userRole !== RoleName.Superuser) {
      payload.isInternal = undefined;
    }
    return this.usersService.createUserInvite(payload);
  }

  @Patch()
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async updateUser(
    @Body() payload: UpdateUserDto,
    @ActiveUser('role') userRole: string,
  ) {
    // Only superuser can set isInternal — strip it for other roles
    if (userRole !== RoleName.Superuser) {
      payload.isInternal = undefined;
    }
    await this.usersService.updateUser(payload);
  }

  @Delete('delete')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async deleteUser(
    @Body() payload: DeleteUserDto,
    @ActiveUser() activeUser: ActiveUserDto,
  ) {
    await this.usersService.deleteUser(activeUser, payload.id);
  }
}
