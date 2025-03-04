import { DEFAULT_PAGE_LIMIT } from '../constants';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { Max } from 'class-validator';

export type OrderType = 'ASC' | 'DESC';

export const getPaginationRequestParams = (query: Partial<BaseQueryDto>) => {
  const take = query.perPage || DEFAULT_PAGE_LIMIT;
  const page = query.page || 1;
  const skip = page > 0 ? take * (page - 1) : 0;
  return { skip, take };
};

export class BaseQueryDto {
  @ApiPropertyOptional()
  id?: string;

  @ApiPropertyOptional()
  @Type(() => Number)
  page: number = 1;

  @ApiPropertyOptional()
  @Type(() => Number)
  @Max(50, { message: 'perPage should not be more than 50' })
  perPage: number = DEFAULT_PAGE_LIMIT;

  @ApiPropertyOptional()
  q?: string;

  get take(): number {
    return getPaginationRequestParams(this).take;
  }

  get skip(): number {
    return getPaginationRequestParams(this).skip;
  }

  @ApiPropertyOptional()
  search: string;

  @ApiPropertyOptional()
  searchField: string;

  @ApiPropertyOptional()
  sort: OrderType;

  @ApiPropertyOptional()
  sortBy: string;
}
