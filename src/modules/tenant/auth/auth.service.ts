import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { SignInDto } from './dto/sign-in.dto';
import { UsersService } from '../user/users.service';
import { ActiveUserData } from '../../../common/interfaces/active-user-data.interface';
import { ApiConfigService } from '../../../shared/services/api-config.service';
import { RedisService } from '../../../redis/redis.service';
import { jwtDecode } from 'jwt-decode';
import {
  InvalidRefreshTokenError,
  TenantNotFoundException,
  UserEmailNotFoundException,
} from './auth.error';
import { Connection } from 'typeorm';
import { CONNECTION } from '../../tenancy/tenancy.symbols';
import { ContextProvider } from '../../../providers/context.provider';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { Tenant } from '../../public/tenants/tenant.entity';
import { User } from '../user/entities/user-otp.entity';
import {ProxyService} from "../proxy/proxy.service";

@Injectable()
export class AuthService {
  private readonly dbConnection: Connection;

  constructor(
    @Inject(CONNECTION) connection: Connection,
    private readonly configService: ApiConfigService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly redisService: RedisService,
    private readonly proxyService: ProxyService
  ) {
    this.dbConnection = connection;
  }

  async signIn(
    signInDto: SignInDto,
  ): Promise<{ ref: string; tenant?: Tenant }> {
    const { email } = signInDto;

    // DEBUG
    const userTest = await this.usersService.findOneByEmailOrFail(email);
    console.log('user result: ', userTest);

    const tenant = await this.proxyService.getTenant(ContextProvider.getTenantNameSpace());

    if (!tenant) {
      throw new TenantNotFoundException();
    }

    console.log('non tenanted result', tenant);

    const user = await this.usersService.findOneByEmailOrFail(email);
    if (!user) {
      throw new UserEmailNotFoundException();
    }

    const userOTP = await this.usersService.createOTP(user);
    return {
      tenant,
      ref: userOTP.id,
    };
  }

  async validateUserOTP(verifyOtp: VerifyOtpDto): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
    tenant: any;
  }> {
    const user = await this.usersService.verifyUserOTP(verifyOtp);
    const tenants: { id: string; name: string }[] =
      await this.dbConnection.query(`SELECT id, name from public.tenants`);
    const tokens = await this.generateAccessTokens(user);

    return {
      ...tokens,
      tenant: tenants.find(
        (t) => (t.name = ContextProvider.getTenantNameSpace()),
      ),
    };
  }

  async signOut(id: string): Promise<void> {
    await this.redisService.del(`user-${id}`);
  }

  async refresh(
    token: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const payload = this.jwtService.verify(token, {
        secret: this.configService.authConfig.jwtRefreshSecret,
      });

      return await this.generateAccessTokens(payload);
    } catch (err) {
      throw new InvalidRefreshTokenError();
    }
  }

  async generateAccessTokens(
    user: Partial<User | ActiveUserData>,
  ): Promise<{ accessToken: string; refreshToken: string; expiresAt: number }> {
    const tokenId = randomUUID();

    const tenantSubDomain = ContextProvider.getTenantNameSpace();
    await this.redisService.set(`user-${tenantSubDomain}-${user.id}`, tokenId);
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
      tenantName: tenantSubDomain,
      tokenId,
    } as ActiveUserData;

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.authConfig.jwtSecret,
        expiresIn: this.configService.authConfig.jwtAbsoluteExpirationTime,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.authConfig.jwtRefreshSecret,
        expiresIn: this.configService.authConfig.jwtRefreshExpirationTime,
      }),
    ]);

    const decodedJwt = jwtDecode(accessToken);
    const expiredDate = new Date(0);
    expiredDate.setUTCSeconds(Number(decodedJwt.exp));

    return { accessToken, refreshToken, expiresAt: expiredDate.getTime() };
  }
}
