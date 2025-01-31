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
