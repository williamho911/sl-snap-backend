import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RejectDocumentDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    description: 'Reason for rejecting the dataset',
    example: 'Classification results contain too many errors',
  })
  reason: string;
}
