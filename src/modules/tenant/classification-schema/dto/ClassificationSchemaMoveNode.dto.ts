import {
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsNumber,
  Min,
} from 'class-validator';

export class ClassificationSchemaMoveNodeDto {
  @IsNotEmpty()
  @IsUUID()
  nodeId!: string;

  @IsOptional()
  @IsUUID()
  newParentId?: string; // null means move to root level

  @IsOptional()
  @IsNumber()
  @Min(0)
  newSortOrder?: number; // Position among siblings
}
