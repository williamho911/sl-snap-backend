import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { ActiveUserData } from '../../../../common/interfaces/active-user-data.interface';
import { REQUEST_USER_KEY, roleGuardKey } from '../../../../common/constants';
import { ApiConfigService } from '../../../../shared/services/api-config.service';
import { RedisService } from '../../../../redis/redis.service';
import { RoleName } from '../../user/users.constant';
import { NoPermissionException } from '../auth.error';
import { ContextProvider } from '../../../../providers/context.provider';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly configService: ApiConfigService,
    private readonly jwtService: JwtService,
    private readonly redisService: RedisService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.getToken(request);
    if (!token) {
      throw new UnauthorizedException('Authorization token is required');
    }

    try {
      const { jwtSecret } = this.configService.authConfig;
      const payload = await this.jwtService.verifyAsync<ActiveUserData>(token, {
        secret: jwtSecret,
      });

      const tenantSubDomain = ContextProvider.getTenantNameSpace();
      if (
        payload.tenantName !== 'cmrs' &&
        tenantSubDomain !== payload.tenantName
      ) {
        throw new UnauthorizedException('Authorization token is not valid');
      }

      const isValidToken = await this.redisService.validateToken(
        `user-${payload.tenantName}-${payload.id}`,
        payload.tokenId,
      );
      if (!isValidToken) {
        throw new UnauthorizedException('Authorization token is not valid');
      }

      const rolesFromClass =
        this.reflector.get<RoleName[]>(roleGuardKey, context.getClass()) || [];
      const rolesFromFunction =
        this.reflector.get<RoleName[]>(roleGuardKey, context.getHandler()) ||
        [];
      const roles = [...rolesFromClass, ...rolesFromFunction];

      if (roles.length > 0 && !roles.includes(payload.role)) {
        throw new NoPermissionException();
      }

      request[REQUEST_USER_KEY] = payload;
    } catch (error) {
      const knownError = error as { message: string; statusCode: number };
      throw new UnauthorizedException(knownError.message);
    }

    return true;
  }

  private getToken(request: Request) {
    const [_, token] =
      (request.headers as { authorization?: string })?.authorization?.split(
        ' ',
      ) ?? [];
    return token;
  }
}
