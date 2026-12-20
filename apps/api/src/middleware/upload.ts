import { randomUUID } from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { HttpError } from '../lib/errors';
import { ensureDir } from '../lib/storage';

const ALLOWED = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.png', '.jpg', '.jpeg']);

/** Disk uploader that writes into uploads/<folder>/ with a random file name. */
export function uploader(folder: string) {
  ensureDir(folder);
  return multer({
    storage: multer.diskStorage({
      // checked on every upload: if the host wiped its disk after a redeploy the folder is simply created again
      destination: (_req, _file, cb) => cb(null, ensureDir(folder)),
      filename: (_req, file, cb) => cb(null, randomUUID() + path.extname(file.originalname).toLowerCase()),
    }),
    limits: { fileSize: 25 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED.has(path.extname(file.originalname).toLowerCase())) {
        return cb(new HttpError(400, 'File type not allowed (use PDF, Office, CSV or image files)'));
      }
      cb(null, true);
    },
  });
}
