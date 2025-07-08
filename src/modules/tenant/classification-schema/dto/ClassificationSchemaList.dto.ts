import { Expose, Type } from 'class-transformer';

export class ClassificationSchemaListDto {
  @Expose()
  id!: string;

  @Expose()
  abbreviation!: string;

  @Expose()
  name!: string;

  @Expose()
  definition!: string;

  @Expose()
  examples?: string;

  @Expose()
  status!: boolean;

  @Expose()
  createdAt!: Date;

  @Expose()
  updatedAt!: Date;

  // Tree structure fields
  @Expose()
  parentId?: string;

  @Expose()
  level!: number;

  @Expose()
  sortOrder!: number;

  @Expose()
  path?: string;

  // Nested children for tree representation
  @Expose()
  @Type(() => ClassificationSchemaListDto)
  children?: ClassificationSchemaListDto[];

  // Computed fields
  @Expose()
  hasChildren?: boolean;

  @Expose()
  childrenCount?: number;
}
