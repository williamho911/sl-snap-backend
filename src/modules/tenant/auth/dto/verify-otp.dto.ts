import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, MaxLength, MinLength } from 'class-validator';

export class VerifyOtpDto {
  @ApiProperty({
    description: 'User OTP',
    example: '123456',
  })
  @MinLength(6, {
    message: 'Invalid OTP',
  })
  @MaxLength(6, {
    message: 'Invalid OTP',
  })
  @IsNotEmpty()
  code!: string;

  @IsNotEmpty()
  ref!: string;
}
