import type { Request } from 'express';
import { AuditLog } from '../models';

export async function audit(
  req: Request,
  action: string,
  meta: Record<string, unknown> = {},
  actor?: { id?: string; email?: string },
) {
  try {
    await AuditLog.create({
      action,
      actorId: actor?.id ?? req.auth?.id,
      actorEmail: actor?.email,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      meta,
    });
  } catch (err) {
    console.error('audit log failed', err);
  }
}
