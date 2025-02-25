import { ApiProperty } from '@nestjs/swagger';

export class BasePaginationResponseDto {
  @ApiProperty()
  page: number;

  @ApiProperty()
  perPage: number;

  @ApiProperty()
  total: number;

  @ApiProperty()
  totalPages: number;
}

export class ErrorModel {
  @ApiProperty({
    type: String,
  })
  code: string;

  @ApiProperty({
    type: String,
  })
  reason?: string | null;

  @ApiProperty({
    type: Object,
    nullable: true,
    description:
      'Additional data that frontend can use will be sent via this field.',
  })
  metadata?: object | null;

  @ApiProperty({
    type: String,
    description:
      'For debugging purpose only. Do not attempt to reference to this field from frontend side, because the error message has no clear standard and may change from time to time during development.',
  })
  message: string;
}

export class BaseResponseDto<T> {
  @ApiProperty({ nullable: true })
  data?: T | null;

  @ApiProperty({ required: false })
  pagination?: BasePaginationResponseDto;

  error?: ErrorModel | null;

  constructor(data?: T) {
    this.data = data;
    this.error = null;
  }
}
