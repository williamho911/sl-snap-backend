import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  MaxLength,
} from 'class-validator';
import { RoleName } from '../users.constant';

export class UserInviteDto {
  @ApiProperty({
    description: 'Email of the user',
    example: 'email@test.com',
  })
  @IsEmail()
  @MaxLength(255)
  @IsNotEmpty()
  readonly email!: string;

  @IsIn(Object.values(RoleName))
  @IsNotEmpty()
  role!: RoleName;

  @IsArray()
  tenants?: string[];

  @IsBoolean()
  @IsOptional()
  isInternal?: boolean;
}
