import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import { env, isProd } from '../config';

export type Role = 'investor' | 'admin';

export const signAccess = (id: string, role: Role) =>
  jwt.sign({ role }, env.JWT_ACCESS_SECRET, { subject: id, expiresIn: '15m' });

/**
 * Sessions end after inactivity. The access token lasts 15 minutes and the refresh token 30 minutes; the website
 * renews both while the person is active (see IdleLogout in the web app), so an idle or closed browser is signed
 * out by the server too, not only by the page.
 */
export const REFRESH_MINUTES = 30;
export const signRefresh = (id: string, role: Role) =>
  jwt.sign({ role }, env.JWT_REFRESH_SECRET, { subject: id, expiresIn: `${REFRESH_MINUTES}m` });

export const verifyAccess = (token: string) => jwt.verify(token, env.JWT_ACCESS_SECRET) as jwt.JwtPayload;
export const verifyRefresh = (token: string) => jwt.verify(token, env.JWT_REFRESH_SECRET) as jwt.JwtPayload;

export function issueSession(res: Response, id: string, role: Role) {
  const accessToken = signAccess(id, role);
  const refreshToken = signRefresh(id, role);
  const base = { httpOnly: true, sameSite: 'lax' as const, secure: isProd };
  res.cookie('access_token', accessToken, { ...base, maxAge: 15 * 60 * 1000, path: '/' });
  res.cookie('refresh_token', refreshToken, { ...base, maxAge: REFRESH_MINUTES * 60 * 1000, path: '/api/auth' });
  return { accessToken, refreshToken };
}

export function clearSession(res: Response) {
  res.clearCookie('access_token', { path: '/' });
  res.clearCookie('refresh_token', { path: '/api/auth' });
}

/** Random one-time token; only the SHA-256 hash is stored in the database. */
export function createOneTimeToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, hash: hashToken(token), expires: new Date(Date.now() + 48 * 3600 * 1000) };
}
export const hashToken = (t: string) => crypto.createHash('sha256').update(t).digest('hex');
