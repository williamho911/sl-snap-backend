import type { NextFunction, Request, Response } from 'express';
// Extend the Express Request interface
declare global {
  namespace Express {
    interface Request {
      tenantId: string;
    }
  }
}

const TENANT_HEADER = 'x-tenant-id';

export function tenancyMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const header = req.headers[TENANT_HEADER] as string;
  req.tenantId = header?.toString() || '';

  next();
}
