import {
  IsNotEmpty,
  IsString,
  IsBoolean,
  IsOptional,
  IsUUID,
  IsNumber,
  Min,
} from 'class-validator';

export class ClassificationSchemaEditDto {
  @IsNotEmpty()
  @IsString()
  id!: string;

  @IsOptional()
  @IsString()
  abbreviation?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  definition?: string;

  @IsOptional()
  @IsString()
  examples?: string;

  @IsOptional()
  @IsBoolean()
  status?: boolean;

  // Tree structure fields
  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  level?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  sortOrder?: number;
}
