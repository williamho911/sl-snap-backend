import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { MulterError } from 'multer';

@Catch(MulterError)
export class MulterExceptionFilter implements ExceptionFilter {
  catch(exception: MulterError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const statusMap: Record<string, number> = {
      LIMIT_FILE_SIZE: HttpStatus.PAYLOAD_TOO_LARGE,
      LIMIT_FILE_COUNT: HttpStatus.BAD_REQUEST,
      LIMIT_UNEXPECTED_FILE: HttpStatus.BAD_REQUEST,
    };

    const status = statusMap[exception.code] ?? HttpStatus.BAD_REQUEST;
    response.status(status).json({ statusCode: status, message: exception.message });
  }
}
