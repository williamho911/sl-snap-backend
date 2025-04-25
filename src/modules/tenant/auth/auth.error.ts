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

export class UserEmailNotFoundException extends HttpException {
  constructor() {
    super(
      {
        message: 'User email does not exist',
        code: 'ERROR_USER_EMAIL_DOES_NOT_EXIST',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class TenantNotFoundException extends HttpException {
  constructor() {
    super(
      {
        message: 'Tenant not found',
        code: 'TENANT_DOES_NOT_EXIST',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class TenantServiceStoppedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Tenant Service Stopped',
        code: 'TENANT_SERVICE_STOPPED',
      },
      HttpStatus.BAD_REQUEST,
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

export class InvalidRefreshTokenError extends HttpException {
  constructor() {
    super(
      {
        message: 'Invalid refresh token',
        code: 'ERROR_INVALID_REFRESH_TOKEN',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}
