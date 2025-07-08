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
  abbreviation!: string; // e.g., WO, AO, TS, MR, TO, TF

  @IsNotEmpty()
  @IsString()
  name!: string; // Full name

  @IsNotEmpty()
  @IsString()
  definition!: string; // Description/definition

  @IsOptional()
  @IsString()
  examples?: string; // Optional examples or sample keywords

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
