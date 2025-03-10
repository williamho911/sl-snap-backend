import { IsArray } from 'class-validator';

export class EmailListDto {
  @IsArray()
  recipients!: string[];
}
