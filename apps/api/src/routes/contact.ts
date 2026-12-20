import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config';
import { emailLayout, sendMail } from '../lib/mailer';
import { Message } from '../models';

const router = Router();
const limiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });

router.post('/', limiter, async (req, res) => {
  const body = z
    .object({
      name: z.string().trim().min(2).max(100),
      email: z.email(),
      subject: z.string().trim().max(150).optional(),
      message: z.string().trim().min(10, 'Please write a little more').max(5000),
    })
    .parse(req.body);
  await Message.create(body);
  // every inquiry is forwarded to the company inbox (ADMIN_NOTIFY_EMAIL, else SUPPORT_EMAIL; both default to info@solaraglobal.us).
  // Reply-To is the visitor, so answering from the inbox goes straight to them.
  const to = env.ADMIN_NOTIFY_EMAIL || env.SUPPORT_EMAIL || 'info@solaraglobal.us';
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
  await sendMail({
    to,
    replyTo: body.email,
    subject: `Website inquiry: ${body.subject || 'No subject'}`,
    html: emailLayout('New website inquiry', `<p><strong>${esc(body.name)}</strong> (${esc(body.email)})</p><p>${esc(body.message).replace(/\n/g, '<br>')}</p>`),
  }).catch(() => false);
  res.json({ ok: true });
});

export default router;
