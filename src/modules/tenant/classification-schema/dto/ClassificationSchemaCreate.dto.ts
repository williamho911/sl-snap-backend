import {
  IsNotEmpty,
  IsString,
  IsBoolean,
  IsOptional,
  IsUUID,
  IsNumber,
  Min,
} from 'class-validator';

export class ClassificationSchemaCreateDto {
  @IsNotEmpty()
  @IsString()
  name!: string;

  @IsNotEmpty()
  @IsString()
  definition!: string;

  @IsOptional()
  @IsBoolean()
  status?: boolean = true;

  // Tree structure fields
  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  level?: number = 0;

  @IsOptional()
  @IsNumber()
  @Min(0)
  sortOrder?: number = 0;
}
