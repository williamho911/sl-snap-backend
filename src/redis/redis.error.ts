import { HttpException, HttpStatus } from '@nestjs/common';

export class CannotSaveDataException extends HttpException {
  constructor() {
    super(
      {
        message: 'cannot save data',
        code: 'ERROR_CANNOT_SAVE_DATA',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

export class NoDataFoundException extends HttpException {
  constructor() {
    super(
      {
        message: 'no data found',
        code: 'ERROR_NO_DATA_FOUND',
      },
      HttpStatus.NOT_FOUND,
    );
  }
}
