import {
  ClassSerializerInterceptor,
  Controller,
  Post,
  UseInterceptors,
  HttpCode,
  HttpStatus,
  Body,
  Get,
} from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { SignInDto } from './dto/sign-in.dto';
import { AuthService } from './auth.service';
import { ActiveUser } from '../../../common/decorators/active-user.decorator';
import { RoleName } from '../user/users.constant';
import { Roles } from '../../../decorators/roles.decorator';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { Tenant } from '../../public/tenants/tenant.entity';

@Controller('auth')
@UseInterceptors(ClassSerializerInterceptor)
export class AuthController {
  constructor(private authService: AuthService) {}

  @ApiBadRequestResponse({
    description: 'Return errors for invalid sign in fields',
  })
  @ApiOkResponse({ description: 'User has been successfully signed in' })
  @HttpCode(HttpStatus.OK)
  @Public()
  @Post('sign-in')
  signIn(
    @Body() signInDto: SignInDto,
  ): Promise<{ ref: string; tenant?: Tenant }> {
    return this.authService.signIn(signInDto);
  }

  @ApiBadRequestResponse({
    description: 'Return errors for invalid OTP',
  })
  @ApiOkResponse({ description: 'OTP have verified successfully' })
  @HttpCode(HttpStatus.OK)
  @Public()
  @Post('verify-otp')
  verifyOTP(@Body() payload: VerifyOtpDto): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
    tenant: any;
  }> {
    return this.authService.validateUserOTP(payload);
  }

  @ApiOkResponse({ description: 'User has been successfully signed out' })
  @HttpCode(HttpStatus.OK)
  @Public()
  @Post('sign-out')
  async signOut(@Body() payload: { userId: string }) {
    await this.authService.signOut(payload.userId);
    return true;
  }

  @ApiBadRequestResponse({
    description: 'Return errors for invalid refresh token',
  })
  @ApiOkResponse({ description: 'User token has been refreshed' })
  @HttpCode(HttpStatus.OK)
  @Public()
  @Post('refreshAccessToken')
  refresh(
    @Body('refreshToken') refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    return this.authService.refresh(refreshToken);
  }

  @Get('protected')
  @Roles(RoleName.Superuser)
  getUserInfo(@ActiveUser('id') userId: string) {
    return userId;
  }
}
