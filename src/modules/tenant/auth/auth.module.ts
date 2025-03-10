import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthService } from './auth.service';
import { UsersModule } from '../user/users.module';
import { AuthController } from './auth.controller';
import { JwtModule } from '@nestjs/jwt';
import { RedisModule } from '../../../redis/redis.module';
import { ApiConfigService } from '../../../shared/services/api-config.service';
import { SharedModule } from '../../../shared/shared.module';
import { ProxyModule } from '../proxy/proxy.module';

@Module({
  imports: [
    ConfigModule,
    UsersModule,
    RedisModule,
    SharedModule,
    ProxyModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ApiConfigService],
      useFactory: (configService: ApiConfigService) => {
        return {
          secret: configService.authConfig.jwtSecret,
          signOptions: {
            expiresIn: configService.authConfig.jwtAbsoluteExpirationTime,
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
