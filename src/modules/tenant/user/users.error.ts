import { HttpException, HttpStatus } from '@nestjs/common';

export class WrongUserloginPasswordException extends HttpException {
  constructor() {
    super(
      {
        message: 'incorrect user login or password',
        code: 'ERROR_WRONG_USERLOGIN_OR_PASSWORD',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class UserEmailExistException extends HttpException {
  constructor() {
    super(
      {
        message: 'User email already exist',
        code: 'ERROR_USER_EMAIL_EXIST',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ActionNotAllowedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Action not allowed',
        code: 'ACTION_NOT_ALLOWED',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class InvalidEmailVerificationTokenException extends HttpException {
  constructor() {
    super(
      {
        message: 'Email verification token is invalid',
        code: 'INVALID_EMAIL_VERIFICATION_TOKEN',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class InvalidOTPException extends HttpException {
  constructor() {
    super(
      {
        message: 'OTP is invalid',
        code: 'INVALID_OTP',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class OTPExpiredException extends HttpException {
  constructor() {
    super(
      {
        message: 'OTP has expired, please retry again.',
        code: 'EXPIRED_OTP',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class MaxUserLimitReachedException extends HttpException {
  constructor(role: string) {
    super(
      {
        message: `Max user limit reach for role ${role}`,
        code: 'MAX_USER_LIMIT_REACHED',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class UserDeletionException extends HttpException {
  constructor(message: string) {
    super(
      {
        message,
        code: 'USER_DELETION_NOT_ALLOWED',
      },
      HttpStatus.FORBIDDEN,
    );
  }
}
export class UserInvitationEmailNotSentException extends HttpException {
  constructor(message: string) {
    super(
      {
        message,
        code: 'USER_INVITATION_EMAIL_NOT_SENT',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
