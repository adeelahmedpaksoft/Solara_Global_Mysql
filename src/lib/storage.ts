import fs from 'node:fs';
import path from 'node:path';
import { UPLOAD_ROOT } from '../config';

export function ensureDir(sub: string) {
  const dir = path.join(UPLOAD_ROOT, sub);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Save a buffer under uploads/<sub>/<name> and return the relative stored path. */
export function saveBuffer(sub: string, name: string, data: Uint8Array) {
  const dir = ensureDir(sub);
  fs.writeFileSync(path.join(dir, name), data);
  return `${sub}/${name}`;
}

/** Resolve a stored relative path to an absolute one, refusing anything outside the upload root. */
export function resolveStored(rel: string) {
  const abs = path.resolve(UPLOAD_ROOT, rel);
  if (!abs.startsWith(UPLOAD_ROOT + path.sep)) throw new Error('Invalid file path');
  return abs;
}

/** Largest file we also keep a copy of inside the database (a larger copy might exceed the database server's max_allowed_packet). */
export const DB_COPY_MAX = 8 * 1024 * 1024;

/** Reads a stored file into memory when it is small enough to keep a database copy; otherwise undefined. */
export function readForDbCopy(rel: string): Buffer | undefined {
  try {
    const abs = resolveStored(rel);
    if (fs.statSync(abs).size > DB_COPY_MAX) return undefined;
    return fs.readFileSync(abs);
  } catch {
    return undefined;
  }
}

/** Removes a stored file, ignoring "already gone". */
export function deleteStored(rel?: string | null) {
  if (!rel) return;
  try {
    fs.rmSync(resolveStored(rel), { force: true });
  } catch {
    /* ignore */
  }
}
