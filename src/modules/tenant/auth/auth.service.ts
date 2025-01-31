import { BadRequestException, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { User } from '../user/entities/user.entity';
import { SignInDto } from './dto/sign-in.dto';
import { UsersService } from '../user/users.service';
import { ActiveUserData } from '../../../common/interfaces/active-user-data.interface';
import { ApiConfigService } from '../../../shared/services/api-config.service';
import { RedisService } from '../../../redis/redis.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: ApiConfigService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly redisService: RedisService,
  ) {}

  async signIn(signInDto: SignInDto): Promise<{ accessToken: string }> {
    const { email, password } = signInDto;

    const user = await this.usersService.findOneByEmailOrFail(email);
    if (!user) {
      throw new BadRequestException('Invalid email');
    }

    const isPasswordMatch = await user.validatePassword(password);
    if (!isPasswordMatch) {
      throw new BadRequestException('Invalid password');
    }

    return await this.generateAccessToken(user);
  }

  async generateAccessToken(
    user: Partial<User>,
  ): Promise<{ accessToken: string }> {
    const tokenId = randomUUID();

    await this.redisService.set(`user-${user.id}`, tokenId);

    const accessToken = await this.jwtService.signAsync(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        tokenId,
      } as ActiveUserData,
      {
        secret: this.configService.authConfig.jwtSecret,
        expiresIn: this.configService.authConfig.jwtExpirationTime,
      },
    );

    return { accessToken };
  }
}
