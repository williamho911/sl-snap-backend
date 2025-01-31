import { HttpException, HttpStatus } from '@nestjs/common';

export class MissingUserEmailPasswordException extends HttpException {
  constructor() {
    super(
      {
        message: 'Validation failed: missing email and password',
        code: 'ERROR_MISSING_EMAIL_AND_PASSWORD',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class MissingUserEmailException extends HttpException {
  constructor() {
    super(
      {
        message: 'Validation failed: missing email',
        code: 'ERROR_MISSING_EMAIL',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class MissingPasswordException extends HttpException {
  constructor() {
    super(
      {
        message: 'Validation failed: missing password',
        code: 'ERROR_MISSING_PASSWORD',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class NoPermissionException extends HttpException {
  constructor() {
    super(
      {
        message: 'no permission',
        code: 'ERROR_NO_PERMISSION',
      },
      HttpStatus.FORBIDDEN,
    );
  }
}
