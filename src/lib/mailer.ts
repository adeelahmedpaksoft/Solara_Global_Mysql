import nodemailer from 'nodemailer';
import { env } from '../config';

const transport = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      // a blocked SMTP port must fail fast instead of keeping the investor waiting for minutes
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    })
  : null;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function emailLayout(title: string, bodyHtml: string) {
  return `<div style="font-family:Arial,sans-serif;background:#f4f6fb;padding:24px">
  <div style="max-width:560px;margin:auto;background:#fff;border-radius:12px;overflow:hidden">
    <div style="background:#0F2250;color:#fff;padding:20px 28px;font-size:20px;letter-spacing:3px">SOLARA <span style="color:#D9B45B">GLOBAL</span></div>
    <div style="padding:28px;color:#1b2540;line-height:1.6"><h2 style="margin-top:0">${esc(title)}</h2>${bodyHtml}</div>
    <div style="padding:16px 28px;background:#f4f6fb;color:#6b7691;font-size:12px">This is an automated message from Solara Global.</div>
  </div></div>`;
}

export const button = (href: string, label: string) =>
  `<p><a href="${href}" style="display:inline-block;background:#D9B45B;color:#0F2250;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">${esc(label)}</a></p>`;

/** True when real e-mail can be sent (Resend key or SMTP settings are present). */
export const mailConfigured = Boolean(env.RESEND_API_KEY || env.SMTP_HOST);

/**
 * Sends one e-mail. Order of preference: Resend HTTPS API (RESEND_API_KEY) -> SMTP -> printed in the API log (development).
 * Never throws: a failed e-mail must not break an investment, a login or a confirmation.
 * Returns true when the message was handed to a real mail service.
 */
export async function sendMail(opts: { to: string; subject: string; html: string; text?: string; replyTo?: string; attachments?: { filename: string; content: Buffer }[] }): Promise<boolean> {
  if (env.RESEND_API_KEY) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: env.MAIL_FROM, to: [opts.to], subject: opts.subject, html: opts.html, text: opts.text, reply_to: opts.replyTo, attachments: opts.attachments?.map((a) => ({ filename: a.filename, content: a.content.toString('base64') })) }),
      });
      if (!r.ok) {
        console.error('Email failed to send (Resend):', r.status, await r.text().catch(() => ''));
        return false;
      }
      return true;
    } catch (err) {
      console.error('Email failed to send (Resend):', err);
      return false;
    }
  }
  if (!transport) {
    // Development fallback: print the email so you can copy links from the console.
    console.log(`\n📧  [DEV EMAIL] to: ${opts.to}\n    subject: ${opts.subject}\n    ${opts.text ?? opts.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}\n`);
    return false;
  }
  try {
    await transport.sendMail({ from: env.MAIL_FROM, ...opts });
    return true;
  } catch (err) {
    console.error('Email failed to send:', err);
    return false;
  }
}

/**
 * Welcome letter from the CEO (client's design, "Welcome to Solara Global / Dear Client"). Shown at the top of the
 * registration email for brand-new investors only. Plain HTML so it works in every mail app.
 */
export function welcomeLetterHtml(show: boolean) {
  if (!show) return '';
  return `<div style="border:2px solid #D9B45B;border-radius:10px;padding:24px 22px;margin:0 0 24px;text-align:center;background:#fffdf7">
    <div style="font-size:12px;letter-spacing:3px;color:#B98C34;font-weight:bold">GLOBAL VISION. AMERICAN OPPORTUNITIES.</div>
    <h2 style="font-family:Georgia,serif;color:#0F2250;font-size:26px;margin:10px 0 14px">Welcome to Solara Global</h2>
    <p style="text-align:left;margin:0 0 10px"><strong>Dear Client,</strong></p>
    <p style="text-align:left;margin:0 0 10px">We are delighted to welcome you to Solara Global, a U.S.-based investment portal that connects investors worldwide with diversified investment opportunities in the United States. Our mission is to provide a secure, transparent, and user-friendly platform that makes investing simple, accessible, and rewarding.</p>
    <p style="text-align:left;margin:0 0 16px">Thank you for choosing Solara Global. We look forward to being part of your investment journey.</p>
    <p style="text-align:left;margin:0;color:#0F2250"><strong>CEO – Solara Global</strong><br><span style="font-family:Georgia,serif;font-style:italic;font-size:18px">Mr. Oscar</span></p>
  </div>`;
}

/** Plain text escape for values placed inside e-mail HTML. */
export const escHtml = esc;

/**
 * "Login confirmation": every investor / admin sign-in is e-mailed to the Solara Global inbox (LOGIN_NOTIFY_EMAIL).
 * Fire-and-forget: it never delays or blocks the sign-in.
 */
export function notifyLogin(user: { name: string; email: string; role: string; investorId?: string | null }, ip?: string, userAgent?: string, firstTime = false) {
  if (!env.LOGIN_NOTIFY_EMAIL) return;
  const who = user.role === 'admin' ? 'Admin' : 'Investor';
  const when = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  void sendMail({
    to: env.LOGIN_NOTIFY_EMAIL,
    subject: `${who} signed in${firstTime ? ' (account setup)' : ''}: ${user.name}`,
    html: emailLayout(
      `${who} sign-in${firstTime ? ' · account set up' : ''}`,
      `<p><strong>${esc(user.name)}</strong> (${esc(user.email)}) ${firstTime ? 'created a password and signed in to' : 'signed in to'} the Solara Global ${who === 'Admin' ? 'admin panel' : 'investor portal'}.</p>
       <table style="border-collapse:collapse"><tr><td style="padding:3px 12px 3px 0;color:#6b7691">Role</td><td>${who}</td></tr>
       ${user.investorId ? `<tr><td style="padding:3px 12px 3px 0;color:#6b7691">Investor ID</td><td>${esc(user.investorId)}</td></tr>` : ''}
       <tr><td style="padding:3px 12px 3px 0;color:#6b7691">Time</td><td>${when}</td></tr>
       <tr><td style="padding:3px 12px 3px 0;color:#6b7691">IP address</td><td>${esc(ip ?? 'unknown')}</td></tr>
       <tr><td style="padding:3px 12px 3px 0;color:#6b7691">Device</td><td>${esc((userAgent ?? 'unknown').slice(0, 120))}</td></tr></table>
       <p style="color:#6b7691;font-size:13px">If this was not expected, suspend the account in Admin → Manage Investors.</p>`,
    ),
    text: `${who} signed in: ${user.name} <${user.email}> at ${when} from ${ip ?? 'unknown'}`,
  });
}
