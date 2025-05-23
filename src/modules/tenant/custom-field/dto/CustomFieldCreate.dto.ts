import { IsNotEmpty } from 'class-validator';

export class CustomFieldCreateDto {
  @IsNotEmpty()
  name!: string;
}
