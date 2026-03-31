import { Body, Controller, Delete, ForbiddenException, Get, Patch, Post } from '@nestjs/common';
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
import { ContextProvider } from '../../../providers/context.provider';
import { ApiConfigService } from '../../../shared/services/api-config.service';

@Controller('user')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly redisService: RedisService,
    private readonly configService: ApiConfigService,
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

  @Get('/tenant-info')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  getTenantInfo() {
    const currentTenant = ContextProvider.getTenantNameSpace();
    return {
      slug: currentTenant,
      isPrimaryTenant: currentTenant === this.configService.primaryTenantSlug,
    };
  }

  @Post('invite')
  @Roles(RoleName.Superuser, RoleName.UserAdmin)
  async createUserInvite(
    @Body() payload: UserInviteDto,
    @ActiveUser('role') userRole: string,
  ) {
    const currentTenant = ContextProvider.getTenantNameSpace();
    const isPrimaryTenant = currentTenant === this.configService.primaryTenantSlug;

    // Only superuser can set isInternal — strip it for other roles
    if (userRole !== RoleName.Superuser) {
      payload.isInternal = undefined;
    }

    // Superuser role: only allowed on primary tenant, and only by another superuser
    if (payload.role === RoleName.Superuser) {
      if (!isPrimaryTenant) {
        throw new ForbiddenException(
          'Super Admin role can only be assigned on the primary organization',
        );
      }
      if (userRole !== RoleName.Superuser) {
        throw new ForbiddenException(
          'Only a Super Admin can invite another Super Admin',
        );
      }
    }

    return this.usersService.createUserInvite(payload, isPrimaryTenant);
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
