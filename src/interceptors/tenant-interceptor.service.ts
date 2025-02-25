import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request } from 'express';
import { ContextProvider } from '../providers/context.provider';

@Injectable()
export class TenantInterceptor implements NestInterceptor {
  constructor() {}

  public intercept(_context: ExecutionContext, next: CallHandler) {
    const request = _context.switchToHttp().getRequest<Request>();
    const tenantSubDomain: string = request.headers['x-tenant-id'] as string;
    ContextProvider.setTenantNameSpace(tenantSubDomain);

    return next.handle();
  }
}
