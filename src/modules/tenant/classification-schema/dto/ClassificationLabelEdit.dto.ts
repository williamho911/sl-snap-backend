import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';

export class ClassificationLabelEditDto {
  @ApiProperty({ description: 'Label ID' })
  @IsString()
  @IsNotEmpty()
  id: string;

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

  @ApiProperty({ description: 'Label status' })
  @IsBoolean()
  @IsOptional()
  status?: boolean;
}
