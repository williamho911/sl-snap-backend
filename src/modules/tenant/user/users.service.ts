import { Inject, Injectable, Logger } from '@nestjs/common';
import { Connection, IsNull, Repository } from 'typeorm';

import { CONNECTION } from '../../tenancy/tenancy.symbols';
import { UserNotFoundException } from '../../../exceptions/user-not-found.exception';
import { User, UserOTP, UserTenant } from './entities/user-otp.entity';
import { VerifyOtpDto } from '../auth/dto/verify-otp.dto';
import { UserInviteDto } from './dto/invite-user.dto';
import { UserInvite } from './entities/user-invite.entity';
import { EncryptionService } from '../../../shared/services/encryption.service';
import {
  InvalidEmailVerificationTokenException,
  InvalidOTPException,
  MaxUserLimitReachedException,
  UserDeletionException,
  UserEmailExistException,
  UserInvitationEmailNotSentException,
} from './users.error';
import {
  TenantNotFoundException,
  UserEmailNotFoundException,
} from '../auth/auth.error';
import { ActiveUserData } from '../../../common/interfaces/active-user-data.interface';
import { RoleName } from './users.constant';
import { tenantCMRS } from '../../../common/constants';
import { ProxyService } from '../proxy/proxy.service';
import { ContextProvider } from '../../../providers/context.provider';
import {
  injectVariablesToHTMLTemplate,
  MailerService,
} from '../../../shared/services/mailer.service';
import {
  EmailSubject,
  EmailTemplate,
} from '../../../email-templates/templates';
import { DynamicUrlService } from '../../../shared/services/dynamic-url.service';
import { ActiveUserDto } from '../../../common/dto/ActiveUser.dto';
import { UpdateUserDto } from './dto/UpdateUser.dto';
import { RedisService } from '../../../redis/redis.service';
import { getTenantConnection } from '../../tenancy/tenancy.utils';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  private readonly connection: Connection;
  private readonly usersRepository: Repository<User>;
  private readonly userTenantRepository: Repository<UserTenant>;
  private readonly userOTPRepository: Repository<UserOTP>;
  private readonly userInviteRepository: Repository<UserInvite>;

  constructor(
    @Inject(CONNECTION) connection: Connection,
    private readonly encryptionService: EncryptionService,
    private readonly proxyService: ProxyService,
    private readonly mailerService: MailerService,
    private readonly dynamicUrlService: DynamicUrlService,
    private readonly redisService: RedisService,
  ) {
    this.connection = connection;
    this.usersRepository = connection.getRepository(User);
    this.userOTPRepository = connection.getRepository(UserOTP);
    this.userInviteRepository = connection.getRepository(UserInvite);
    this.userTenantRepository = connection.getRepository(UserTenant);
  }

  async findAll() {
    const tenantNamespace = ContextProvider.getTenantNameSpace();
    const roles =
      tenantNamespace === tenantCMRS
        ? [RoleName.Superuser, RoleName.Admin]
        : [RoleName.UserAdmin, RoleName.User];

    const query = this.usersRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect(
        'user.userTenants',
        'userTenants',
        'userTenants.tenantSlug != :slug',
        { slug: tenantCMRS },
      )
      .where('user.role IN (:...roles)', { roles })
      .orderBy('user.createdAt', 'DESC');

    if (tenantCMRS !== ContextProvider.getTenantNameSpace()) {
      query.andWhere('user.isInternal = :isInternal', { isInternal: false });
    }

    const result = await query.getMany();

    return result.map((user) => ({
      ...user,
      tenants: user.userTenants.map((t) => t.tenantSlug),
    }));
  }

  async findOneByIdOrFail(id: string): Promise<User> {
    const item = await this.usersRepository.findOne({
      where: {
        id,
      },
    });

    if (item) {
      return item;
    }

    throw new UserNotFoundException();
  }

  async verifyEmail(token: string): Promise<string> {
    const userInvite = await this.userInviteRepository.findOne({
      where: { token },
      relations: ['user'],
    });

    if (!userInvite) {
      throw new InvalidEmailVerificationTokenException();
    }

    userInvite.user.isEmailConfirmed = true;
    userInvite.isUsed = true;
    await this.userInviteRepository.save(userInvite);

    return userInvite.user.email;
  }

  async findOneByEmailOrFail(email: string): Promise<User> {
    const item = await this.usersRepository.findOne({
      where: {
        email,
        isEmailConfirmed: true,
        deletedAt: IsNull(),
      },
    });

    if (item) {
      return item;
    }

    throw new UserEmailNotFoundException();
  }

  async findOneByEmail(email: string): Promise<User | null> {
    const item = await this.usersRepository.findOne({
      where: {
        email,
        deletedAt: IsNull(),
      },
    });

    if (item) {
      return item;
    }

    return null;
  }

  async verifyUserOTP(verifyOtp: VerifyOtpDto): Promise<User | undefined> {
    const { code, ref } = verifyOtp;
    const userOTP = await this.userOTPRepository.findOne({
      where: { code, isUsed: false, id: ref },
      relations: ['user'],
    });

    if (userOTP && userOTP.isValid()) {
      await this.userOTPRepository.update({ id: userOTP.id }, { isUsed: true });
      return userOTP.user;
    }

    throw new InvalidOTPException();
  }

  async createOTP(user: User): Promise<UserOTP> {
    const userOTP = UserOTP.createSignInOTP(user);
    return await this.userOTPRepository.save(userOTP);
  }

  async canInviteUserOrFail(role: RoleName) {
    if (ContextProvider.isCMRSTenant()) return true;

    const currentSubscriptionPlan =
      await this.proxyService.getCurrentTenantSubscription();

    if (currentSubscriptionPlan) {
      let currentCount = 0;
      let maxAllowed = 0;

      if (role === RoleName.UserAdmin) {
        currentCount = await this.usersRepository.count({
          where: { role: RoleName.UserAdmin, isInternal: false },
        });
        maxAllowed = currentSubscriptionPlan.maxUserAdmins;
      } else if (role === RoleName.User) {
        currentCount = await this.usersRepository.count({
          where: { role: RoleName.User, isInternal: false },
        });
        maxAllowed = currentSubscriptionPlan.maxUsers;
      } else if (role === RoleName.Admin) {
        currentCount = await this.usersRepository.count({
          where: { role: RoleName.UserAdmin },
        });
        maxAllowed = currentSubscriptionPlan.maxUsers;
      }

      // Check if adding one more user would exceed the limit
      if (maxAllowed >= currentCount + 1) {
        return true; // Can add more users
      }
    }

    throw new MaxUserLimitReachedException(role);
  }

  async updateUser(payload: UpdateUserDto) {
    const { role, id, tenants } = payload;
    const updateUser = await this.findOneByIdOrFail(id);
    if (updateUser) {
      await this.userTenantRepository.delete({ userId: id });
      const tenantSet = new Set(tenants);
      tenantSet.add(tenantCMRS);

      if (tenantSet.size) {
        updateUser.userTenants = [...tenantSet].map((tenantSlug) =>
          UserTenant.create({ tenantSlug }),
        );
      }
      updateUser.role = role;
      await this.usersRepository.save(updateUser);
      await this.redisService.del(`user-${updateUser.id}`);
    }
  }

  async deleteUser(currentUser: ActiveUserDto, deleteUserId: string) {
    let errorMessage = null;
    const deleteUser = await this.findOneByIdOrFail(deleteUserId);
    // Top Level check
    if (deleteUser.id === currentUser.id) {
      errorMessage = `Cannot delete yourself`;
    } else if (deleteUser.role === currentUser.role) {
      errorMessage = `No permission to delete user with same role`;
    }

    // Role level
    switch (currentUser.role) {
      case RoleName.Superuser: {
        break;
      }
      case RoleName.Admin: {
        if (deleteUser.role === RoleName.Superuser) {
          errorMessage = `No permission to delete user with higher authority.`;
        }
        break;
      }
      case RoleName.UserAdmin: {
        if (
          deleteUser.role === RoleName.Superuser ||
          deleteUser.role === RoleName.UserAdmin
        ) {
          errorMessage = `No permission to delete user with higher authority.`;
        }
        break;
      }
      case RoleName.User: {
        errorMessage = `Not permission to delete any system user.`;
        break;
      }
    }

    if (errorMessage) {
      this.logger.log(errorMessage);
      throw new UserDeletionException(errorMessage);
    }

    await this.usersRepository.softDelete({ id: deleteUserId });
  }

  async createUserInvite(userInvite: UserInviteDto) {
    const { email, role } = userInvite;

    // check if user creation limit reached for the tenant.
    await this.canInviteUserOrFail(role);

    const tenant = await this.proxyService.getTenant(
      ContextProvider.getTenantNameSpace(),
    );
    if (!tenant) {
      throw new TenantNotFoundException();
    }

    // Check if user already exists (including soft-deleted users for restoration)
    const existingUser = await this.usersRepository.findOne({
      where: { email },
    });

    let user: User;
    let token = '';

    if (existingUser) {
      // User exists in some form
      const isSoftDeleted = existingUser.deletedAt !== null;
      const isActive = !isSoftDeleted;
      const isEmailConfirmed = existingUser.isEmailConfirmed;

      // Reject if user is active with confirmed email
      if (isActive && isEmailConfirmed) {
        throw new UserEmailExistException();
      }

      // Re-invite or restore the user: update invitation token and sync role/tenants
      user = existingUser;
      user.role = role;
      // Restore soft-deleted user
      if (isSoftDeleted) {
        user.deletedAt = null;
      }
      const tenantSet = new Set(userInvite.tenants || []);
      tenantSet.add(tenantCMRS);

      await this.connection.transaction(async (entityManager) => {
        const message = {
          tenant: ContextProvider.getTenantNameSpace(),
          email: email,
          userId: user.id,
        };
        token = this.encryptionService.encrypt(message);
        const encodedToken = encodeURIComponent(token);

        // Delete old invite records and create new one
        await entityManager.delete(UserInvite, { userId: user.id });

        // Update user role, tenants, and restoration status to match payload
        if (tenantSet.size) {
          user.userTenants = [...tenantSet].map((tenantSlug) =>
            UserTenant.create({ tenantSlug }),
          );
          await entityManager.delete(UserTenant, { userId: user.id });
        }
        await entityManager.save(User, user);

        const userInviteCreated = UserInvite.createUserInvite(user);
        userInviteCreated.token = encodedToken;
        await entityManager.save(UserInvite, userInviteCreated);
      });

      // Restore/update user in tenant schemas if soft-deleted
      if (isSoftDeleted) {
        await Promise.all(
          [...tenantSet].map(async (tenantSlug) => {
            const tenantConn = await getTenantConnection(tenantSlug);
            await tenantConn.transaction(async (entityManager) => {
              const tenantRole =
                tenantSlug === tenantCMRS ? user.role : RoleName.UserAdmin;
              await entityManager.update(
                User,
                { email },
                {
                  deletedAt: null,
                  role: tenantRole,
                },
              );
            });
          }),
        );
      }
    } else {
      // New invite: create user and invite record
      user = new User();
      user.role = role;
      user.email = email;
      const tenantSet = new Set(userInvite.tenants || []);
      tenantSet.add(tenantCMRS);

      if (tenantSet.size) {
        user.userTenants = [...tenantSet].map((tenantSlug) =>
          UserTenant.create({ tenantSlug }),
        );
      }

      await this.connection.transaction(async (entityManager) => {
        const userCreated = await entityManager.save(User, user);
        const userInviteCreated = UserInvite.createUserInvite(userCreated);
        const message = {
          tenant: ContextProvider.getTenantNameSpace(),
          email: email,
          userId: userCreated.id,
        };
        token = this.encryptionService.encrypt(message);
        userInviteCreated.token = encodeURIComponent(token);
        await entityManager.save(UserInvite, userInviteCreated);
      });

      // Create demo user account in tenant schemas (only for new users)
      await Promise.all(
        [...tenantSet].map(async (tenantSlug) => {
          const tenantConn = await getTenantConnection(tenantSlug);
          await tenantConn.transaction(async (entityManager) => {
            const tenantRole =
              tenantSlug === tenantCMRS ? user.role : RoleName.UserAdmin;
            const isEmailConfirmed = tenantSlug !== tenantCMRS;
            await entityManager.save(User, {
              ...user,
              isEmailConfirmed,
              role: tenantRole,
              isInternal: true,
            });
          });
        }),
      );
    }

    const variables = {
      COMPANY_NAME: tenant.name,
      VERIFY_LINK: this.dynamicUrlService.getEmailVerificationUrl(
        token,
        ContextProvider.getTenantNameSpace(),
      ),
      ROLE:
        Object.entries(RoleName).find(([, value]) => value === role)?.[0] || '',
    };

    const contentHTML = await injectVariablesToHTMLTemplate(
      EmailTemplate.UserEmailVerification,
      variables,
    );

    try {
      await this.mailerService.sendEmail(
        email,
        contentHTML,
        EmailSubject.UserEmailVerification,
      );
    } catch (emailError) {
      const error =
        emailError instanceof Error
          ? emailError
          : new Error(String(emailError));
      this.logger.error(
        `Failed to send invitation email to ${email}: ${error.message}`,
        error.stack,
      );
      throw new UserInvitationEmailNotSentException(
        `Failed to send invitation email to ${email}`,
      );
    }
  }

  async getUserTenants(activeUser: ActiveUserData) {
    if (activeUser.role === RoleName.Superuser) {
      return await this.proxyService.getAllTenants();
    }

    const userTenants: { slug: string }[] = await this.connection.query(
      `SELECT tenant_slug AS slug FROM tenant_cmrs.user_tenants WHERE user_id = $1`,
      [activeUser.id],
    );

    if (userTenants.length > 0) {
      return await this.connection.query(
        `SELECT id, name, slug FROM public.tenants WHERE slug = ANY($1)`,
        [userTenants.map(({ slug }) => slug)],
      );
    }

    return [];
  }
}
