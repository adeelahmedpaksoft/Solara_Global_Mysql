import fs from 'node:fs';
import { Router } from 'express';
import { isValidId } from '../db/orm';
import { HttpError } from '../lib/errors';
import { resolveStored } from '../lib/storage';
import { requireAuth } from '../middleware/auth';
import { InvestorDocument, Report } from '../models';

const router = Router();

/** Private file download. Files are never served statically. GET /api/files/report|document/:id */
router.get('/:kind/:id', requireAuth, async (req, res) => {
  const kind = String(req.params.kind);
  const id = String(req.params.id);
  if (!isValidId(id)) throw new HttpError(404, 'File not found');

  let filePath: string | undefined;
  let name: string | undefined;
  let copy: Buffer | undefined;
  let mime: string | undefined;
  if (kind === 'report') {
    const r = await Report.findById(id).select('+data');
    filePath = r?.filePath;
    name = r?.originalName ?? undefined;
    copy = r?.data ?? undefined;
    mime = r?.mimeType ?? undefined;
  } else if (kind === 'document') {
    const d = await InvestorDocument.findById(id).select('+data');
    const allowed = d && (req.auth!.role === 'admin' || !d.user || String(d.user) === req.auth!.id);
    if (allowed) {
      filePath = d.filePath;
      name = d.originalName ?? undefined;
      copy = d.data ?? undefined;
      mime = d.mimeType ?? undefined;
    }
  }
  if (!filePath) throw new HttpError(404, 'File not found');
  const abs = resolveStored(filePath);
  if (fs.existsSync(abs)) return res.download(abs, name ?? 'download');
  // The host wiped its disk (e.g. after a redeploy): serve the copy kept in the database.
  if (copy) {
    res.setHeader('Content-Type', mime || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${(name ?? 'download').replace(/[^\w.\- ]/g, '_')}"`);
    return res.send(copy);
  }
  throw new HttpError(404, 'File not found');
});

export default router;
