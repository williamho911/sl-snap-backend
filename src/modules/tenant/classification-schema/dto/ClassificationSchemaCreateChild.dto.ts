import {
  IsNotEmpty,
  IsString,
  IsBoolean,
  IsOptional,
  IsUUID,
  IsNumber,
  Min,
} from 'class-validator';

export class ClassificationSchemaCreateChildDto {
  @IsNotEmpty()
  @IsUUID()
  parentId!: string;

  @IsNotEmpty()
  @IsString()
  abbreviation!: string; // e.g., MR, TO, TF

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

  @IsOptional()
  @IsNumber()
  @Min(0)
  sortOrder?: number = 0; // Position among siblings
}
