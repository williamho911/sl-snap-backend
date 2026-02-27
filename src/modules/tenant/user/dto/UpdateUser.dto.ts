import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsUUID,
} from 'class-validator';
import { RoleName } from '../users.constant';

export class UpdateUserDto {
  @IsUUID()
  @IsNotEmpty()
  readonly id!: string;

  @IsIn(Object.values(RoleName))
  @IsNotEmpty()
  role!: RoleName;

  @IsArray()
  @IsOptional()
  tenants?: string[];

  @IsBoolean()
  @IsOptional()
  isInternal?: boolean;
}
