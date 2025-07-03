import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';

export class ClassificationLabelCreateDto {
  @ApiProperty({ description: 'Label name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Label definition' })
  @IsString()
  @IsNotEmpty()
  definition: string;

  @ApiProperty({
    description: 'Comma-separated keywords',
    example: 'keyword1, keyword2, keyword3',
  })
  @IsString()
  @IsOptional()
  keywords?: string;

  @ApiProperty({ description: 'Label status', default: true })
  @IsBoolean()
  @IsOptional()
  status?: boolean = true;
}
