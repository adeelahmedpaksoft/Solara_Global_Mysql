import { defineModel } from '../db/orm';
import { pool } from '../db/pool';

/**
 * The database tables (MySQL). Each model lists its fields; the table and its columns are created automatically
 * when the API starts (see migrate() at the bottom), so there is nothing to import by hand.
 * A field called "plan.months" is stored in the column plan_months and read back as plan.months.
 */

/* ---------- Users (investors + admins) ---------- */
export interface UserFields {
  name: string;
  email: string;
  passwordHash?: string | null;
  role: 'investor' | 'admin';
  status: 'active' | 'suspended';
  phone?: string | null;
  country?: string | null;
  address?: string | null;
  // how the investor wants to be paid back (chosen in the portal; shown to admins on Payouts)
  repayment?: { method?: string | null; details?: string | null; updatedAt?: Date | null } | null;
  // set-password / reset flow (the token is stored hashed)
  setupTokenHash?: string | null;
  setupTokenExpires?: Date | null;
  // brute-force protection
  failedLogins: number;
  lockUntil?: Date | null;
  lastFailedAt?: Date | null;
  lastLoginAt?: Date | null;
  // after 3 failed sign-ins the investor must confirm their email and choose a new password
  resetRequired: boolean;
  // unique number shown in the investor portal, and the code used in the referral program
  investorId?: string | null;
  referralCode?: string | null;
}
export const User = defineModel<UserFields>({
  table: 'users',
  fields: [
    { path: 'name', type: 'string', required: true },
    { path: 'email', type: 'string', len: 190, required: true, unique: true, lower: true },
    { path: 'passwordHash', type: 'string' },
    { path: 'role', type: 'string', len: 16, default: 'investor', index: true },
    { path: 'status', type: 'string', len: 16, default: 'active' },
    { path: 'phone', type: 'string', len: 60 },
    { path: 'country', type: 'string', len: 120 },
    { path: 'address', type: 'text' },
    { path: 'repayment.method', type: 'string', len: 30 },
    { path: 'repayment.details', type: 'text' },
    { path: 'repayment.updatedAt', type: 'date' },
    { path: 'setupTokenHash', type: 'string', len: 128 },
    { path: 'setupTokenExpires', type: 'date' },
    { path: 'failedLogins', type: 'int', default: 0 },
    { path: 'lockUntil', type: 'date' },
    { path: 'lastFailedAt', type: 'date' },
    { path: 'lastLoginAt', type: 'date' },
    { path: 'resetRequired', type: 'boolean', default: false },
    { path: 'investorId', type: 'string', len: 40, unique: true },
    { path: 'referralCode', type: 'string', len: 40, unique: true },
  ],
});

/* ---------- Investments (one per checkout) ---------- */
export interface InvestmentFields {
  reference: string;
  user?: string | null;
  amount: number; // dollars. After an admin confirms a payment this is the amount actually received.
  requestedAmount?: number | null; // what the investor said they would send, kept when the received amount was different
  receivedAmount?: number | null; // set by the admin when confirming the payment
  confirmedBy?: string | null; // e-mail of the admin who confirmed
  currency?: string | null;
  // pending = "processing" until an admin confirms the payment was received
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  method?: string | null; // bank_wire | crypto | zelle | (old: paypal | bank_ach | remitly | xoom | western_union | moneygram)
  // chosen investment plan (percentage = total return over the term)
  plan?: { id?: string | null; months?: number | null; percentage?: number | null } | null;
  startDate?: Date | null; // set when the payment is confirmed
  payoutDate?: Date | null; // startDate + plan months
  referredBy?: string | null;
  referralCode?: string | null;
  investor?: { fullName?: string | null; email?: string | null; phone?: string | null; country?: string | null; address?: string | null } | null;
  legal?: {
    terms?: boolean | null; // old checkout only
    agreement?: boolean | null; // Investment Agreement read and accepted
    ageAuthority?: boolean | null; // Age and Authority Acknowledgment Clause accepted
    age18?: boolean | null; // confirms the investor is 18 or older
    risk?: boolean | null;
    accuracy?: boolean | null;
    signatureName?: string | null;
    acceptedAt?: Date | null;
    ip?: string | null;
  } | null;
  agreement?: string | null; // id of the signed-agreement document
  addedBy?: string | null; // e-mail of the admin who entered this investment by hand (the investor did not sign online)
  paidAt?: Date | null;
  // set by an admin once the final payout (principal + return) has been sent to the investor
  payoutPaidAt?: Date | null;
  payoutPaidBy?: string | null;
  referralBonusPaidAt?: Date | null; // the $30 referral bonus for this (referred) investment was paid to the referrer
  referralBonusPaidBy?: string | null;
  referralBonusMethod?: 'account' | 'zelle' | 'crypto' | 'other' | null; // how the $30 was given: credited to the account, Zelle, crypto ...
  // when the bonus was credited "to the account": id of the REFERRER's investment whose final payout carries the $30 as a separate line
  referralBonusCreditedTo?: string | null;
}
export const Investment = defineModel<InvestmentFields>({
  table: 'investments',
  fields: [
    { path: 'reference', type: 'string', len: 60, required: true, unique: true },
    { path: 'user', type: 'id', col: 'user_id', index: true },
    { path: 'amount', type: 'decimal', required: true },
    { path: 'requestedAmount', type: 'decimal' },
    { path: 'receivedAmount', type: 'decimal' },
    { path: 'confirmedBy', type: 'string' },
    { path: 'currency', type: 'string', len: 10, default: 'usd' },
    { path: 'status', type: 'string', len: 16, default: 'pending', index: true },
    { path: 'method', type: 'string', len: 40 },
    { path: 'plan.id', type: 'string', len: 20 },
    { path: 'plan.months', type: 'int' },
    { path: 'plan.percentage', type: 'decimal' },
    { path: 'startDate', type: 'date' },
    { path: 'payoutDate', type: 'date' },
    { path: 'referredBy', type: 'id', col: 'referred_by_id', index: true },
    { path: 'referralCode', type: 'string', len: 40 },
    { path: 'investor.fullName', type: 'string' },
    { path: 'investor.email', type: 'string' },
    { path: 'investor.phone', type: 'string', len: 60 },
    { path: 'investor.country', type: 'string', len: 120 },
    { path: 'investor.address', type: 'text' },
    { path: 'legal.terms', type: 'boolean' },
    { path: 'legal.agreement', type: 'boolean' },
    { path: 'legal.ageAuthority', type: 'boolean' },
    { path: 'legal.age18', type: 'boolean' },
    { path: 'legal.risk', type: 'boolean' },
    { path: 'legal.accuracy', type: 'boolean' },
    { path: 'legal.signatureName', type: 'string' },
    { path: 'legal.acceptedAt', type: 'date' },
    { path: 'legal.ip', type: 'string', len: 64 },
    { path: 'agreement', type: 'id', col: 'agreement_id' },
    { path: 'addedBy', type: 'string' },
    { path: 'paidAt', type: 'date' },
    { path: 'payoutPaidAt', type: 'date' },
    { path: 'payoutPaidBy', type: 'string' },
    { path: 'referralBonusPaidAt', type: 'date' },
    { path: 'referralBonusPaidBy', type: 'string' },
    { path: 'referralBonusMethod', type: 'string', len: 20 },
    { path: 'referralBonusCreditedTo', type: 'id', col: 'referral_bonus_credited_to_id', index: true },
  ],
});

/* ---------- Private project updates ---------- */
export interface UpdateFields {
  title: string;
  body: string;
  author?: string | null;
}
export const Update = defineModel<UpdateFields>({
  table: 'updates',
  fields: [
    { path: 'title', type: 'string', required: true },
    { path: 'body', type: 'longtext', required: true },
    { path: 'author', type: 'id', col: 'author_id' },
  ],
});

/* ---------- Quarterly reports ---------- */
export interface ReportFields {
  title: string;
  period?: string | null; // e.g. "Q1 2026"
  filePath: string;
  originalName?: string | null;
  mimeType?: string | null;
  size?: number | null;
  data?: Buffer | null; // copy of the file (<= 8 MB) so it survives a host that wipes its disk on redeploy
  uploadedBy?: string | null;
}
export const Report = defineModel<ReportFields>({
  table: 'reports',
  fields: [
    { path: 'title', type: 'string', required: true },
    { path: 'period', type: 'string', len: 80 },
    { path: 'filePath', type: 'string', required: true, len: 400 },
    { path: 'originalName', type: 'string', len: 400 },
    { path: 'mimeType', type: 'string', len: 120 },
    { path: 'size', type: 'int' },
    { path: 'data', type: 'buffer', hidden: true },
    { path: 'uploadedBy', type: 'id', col: 'uploaded_by_id' },
  ],
});

/* ---------- Signed agreements (and any investor-specific files) ---------- */
export interface DocumentFields {
  title: string;
  category: string;
  kind: 'general' | 'agreement';
  user?: string | null; // empty = visible to every investor
  filePath: string;
  originalName?: string | null;
  mimeType?: string | null;
  size?: number | null;
  data?: Buffer | null; // copy of the file (<= 8 MB), see Report.data
}
export const InvestorDocument = defineModel<DocumentFields>({
  table: 'investor_documents',
  fields: [
    { path: 'title', type: 'string', required: true },
    { path: 'category', type: 'string', len: 120, default: 'General' },
    { path: 'kind', type: 'string', len: 20, default: 'general', index: true },
    { path: 'user', type: 'id', col: 'user_id', index: true },
    { path: 'filePath', type: 'string', required: true, len: 400 },
    { path: 'originalName', type: 'string', len: 400 },
    { path: 'mimeType', type: 'string', len: 120 },
    { path: 'size', type: 'int' },
    { path: 'data', type: 'buffer', hidden: true },
  ],
});

/* ---------- Contact form messages ---------- */
export interface MessageFields {
  name: string;
  email: string;
  subject?: string | null;
  message: string;
}
export const Message = defineModel<MessageFields>({
  table: 'messages',
  fields: [
    { path: 'name', type: 'string', required: true },
    { path: 'email', type: 'string', required: true },
    { path: 'subject', type: 'string', len: 400 },
    { path: 'message', type: 'longtext', required: true },
  ],
});

/* ---------- Security audit log ---------- */
export interface AuditFields {
  action: string;
  actorId?: string | null;
  actorEmail?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  meta?: unknown;
}
export const AuditLog = defineModel<AuditFields>({
  table: 'audit_logs',
  timestamps: 'created',
  fields: [
    { path: 'action', type: 'string', len: 100, required: true, index: true },
    { path: 'actorId', type: 'id', col: 'actor_id' },
    { path: 'actorEmail', type: 'string' },
    { path: 'ip', type: 'string', len: 64 },
    { path: 'userAgent', type: 'text' },
    { path: 'meta', type: 'json' },
  ],
});

/** Creates every table that does not exist yet (and adds missing columns). Runs each time the API starts. */
export async function migrate() {
  await pool.query('CREATE TABLE IF NOT EXISTS `counters` (`id` VARCHAR(60) NOT NULL, `seq` INT NOT NULL DEFAULT 0, PRIMARY KEY (`id`)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
  for (const m of [User, Investment, Update, Report, InvestorDocument, Message, AuditLog]) await m.migrate();
}
