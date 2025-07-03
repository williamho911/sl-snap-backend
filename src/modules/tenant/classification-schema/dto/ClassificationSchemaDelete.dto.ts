import { IsNotEmpty, IsString } from 'class-validator';

export class ClassificationSchemaDeleteDto {
  @IsNotEmpty()
  @IsString()
  id!: string;
}
