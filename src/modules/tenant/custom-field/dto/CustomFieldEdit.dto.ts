import { IsNotEmpty } from 'class-validator';

export class CustomFieldEditDto {
  @IsNotEmpty()
  id!: string;

  @IsNotEmpty()
  name!: string;

  @IsNotEmpty()
  description!: string;
}
