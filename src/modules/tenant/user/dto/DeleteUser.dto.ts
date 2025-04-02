import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class DeleteUserDto {
  @ApiProperty({
    description: 'Email of the user',
    example: 'email@test.com',
  })
  @IsUUID()
  @IsNotEmpty()
  readonly id!: string;
}
