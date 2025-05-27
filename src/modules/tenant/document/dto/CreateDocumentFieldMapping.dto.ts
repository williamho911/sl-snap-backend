import { IsArray, IsInt, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class DocumentFieldMappingDto {
  @IsString()
  @ApiProperty()
  columnName: string;

  @IsString()
  @ApiProperty()
  mappedFieldName: string;

  @IsInt()
  @ApiProperty()
  position: number;
}

export class CreateDocumentFieldMappingDto {
  @IsArray()
  @ApiProperty()
  fields: DocumentFieldMappingDto;
}
