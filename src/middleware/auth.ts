import type { NextFunction, Request, Response } from 'express';
import { verifyAccess, type Role } from '../lib/tokens';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: { id: string; role: Role };
    }
  }
}

/** Accepts the access token from the Authorization header (mobile) or the httpOnly cookie (web). */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : req.cookies?.access_token;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  try {
    const p = verifyAccess(token);
    req.auth = { id: String(p.sub), role: p.role as Role };
    next();
  } catch {
    res.status(401).json({ error: 'Session expired' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.auth?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    next();
  });
}
