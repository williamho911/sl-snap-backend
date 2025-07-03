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
  name!: string;

  @IsNotEmpty()
  @IsString()
  definition!: string;

  @IsOptional()
  @IsBoolean()
  status?: boolean = true;

  @IsOptional()
  @IsNumber()
  @Min(0)
  sortOrder?: number = 0; // Position among siblings
}
