import { Request } from 'express';

export interface ExtendedRequest extends Request {
  correlationId?: string;
  tenantId?: string;
}
