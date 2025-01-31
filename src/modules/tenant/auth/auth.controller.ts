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
  signIn(@Body() signInDto: SignInDto): Promise<{ accessToken: string }> {
    return this.authService.signIn(signInDto);
  }

  @Get('protected')
  @Roles(RoleName.Superuser)
  getUserInfo(@ActiveUser('id') userId: string) {
    return userId;
  }

  // @Post()
  // @ApiCreatedResponse({ description: 'User successfully signed in' })
  // @ApiUnauthorizedResponse({
  //   description: 'Invalid and/or missing credentials',
  // })
  // signin(@Request() req: any): SignInResponse {
  //   return {
  //     accessToken: req.user.accessToken,
  //   };
  // }
}
