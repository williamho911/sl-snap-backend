import { Expose, Type } from 'class-transformer';

export class ClassificationSchemaTreeNodeDto {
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
  parentId?: string;

  @Expose()
  level!: number;

  @Expose()
  sortOrder!: number;

  @Expose()
  path?: string;

  @Expose()
  @Type(() => ClassificationSchemaTreeNodeDto)
  children: ClassificationSchemaTreeNodeDto[] = [];

  @Expose()
  hasChildren!: boolean;

  @Expose()
  childrenCount!: number;

  @Expose()
  createdAt!: Date;

  @Expose()
  updatedAt!: Date;
}

export class ClassificationSchemaTreeDto {
  @Expose()
  @Type(() => ClassificationSchemaTreeNodeDto)
  roots: ClassificationSchemaTreeNodeDto[] = [];

  @Expose()
  totalNodes!: number;

  @Expose()
  maxDepth!: number;
}
