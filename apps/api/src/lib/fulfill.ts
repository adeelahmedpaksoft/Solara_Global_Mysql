import { env } from '../config';
import { Investment, InvestorDocument, User } from '../models';
import { ensureInvestorFields } from './ids';
import { button, emailLayout, escHtml, sendMail, welcomeLetterHtml } from './mailer';
import { instructionsEmailHtml } from './paymentInstructions';
import { addMonths, paymentLabel, totalReturn } from './plans';
import { simplePdf } from './pdf';
import { agreementEn, ageAuthorityClause } from '../content/agreementEn';
import { saveBuffer } from './storage';
import { createOneTimeToken } from './tokens';

/** Always US-style dollars, e.g. $507 or $1,800.50 (cents only when there are some). */
export const money = (amount: number, currency = env.CURRENCY) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase(), minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);

/**
 * STEP 1: called right after the investor submits the checkout.
 * Creates (or finds) the investor account with limited access, stores the signed agreement and emails the
 * investor a link to create their password. The investment stays "pending" (= processing) until an admin
 * confirms that the payment was received (see confirmPayment).
 * Runs once per investment (the agreement id is the "already done" marker).
 */
export async function registerInvestment(investmentId: string) {
  const inv = await Investment.findById(investmentId);
  if (!inv || inv.agreement) return inv;
  const email = (inv.investor?.email ?? '').toLowerCase();

  // 1) find or create the investor account
  let user = await User.findOne({ email });
  const createdNow = !user;
  if (!user) {
    user = await User.create({
      name: inv.investor?.fullName ?? 'Investor',
      email,
      phone: inv.investor?.phone ?? undefined,
      country: inv.investor?.country ?? undefined,
      address: inv.investor?.address ?? undefined,
      role: 'investor',
    });
  }
  await ensureInvestorFields(user);
  inv.user = user._id;

  // 2) signed agreement PDF stored in the investor's private area
  const plan = inv.plan?.months ? `${inv.plan.months} months at ${inv.plan.percentage}%` : 'n/a';
  const A = agreementEn;
  const filled: Record<string, string> = {
    'Investment commitment (USD)': money(inv.amount, inv.currency ?? undefined),
    'Debt terms': plan,
    'Official payment instructions': `${paymentLabel(inv.method)}, reference ${inv.reference}`,
  };
  const pdfBytes = await simplePdf(`${A.title} · ${inv.reference}`, [
    { heading: A.sub, lines: [A.intro] },
    { heading: 'Investor', lines: [
        `Investor: ${inv.investor?.fullName} (${email}). Investor ID: ${user.investorId}.`,
        `Address: ${inv.investor?.address}, ${inv.investor?.country}.`,
        'Issuer: Solara Global Inc.',
    ] },
    { heading: A.recTitle, lines: [A.rec] },
    { heading: ageAuthorityClause.title, lines: ageAuthorityClause.paras },
    ...A.articles.map((art) => ({
      heading: art.title,
      lines: art.sections.flatMap((s) => [`${s.n}. ${s.title}`, s.text]),
    })),
    {
      heading: A.schTitle,
      lines: A.rows.map(([k, v]) => `${k}: ${filled[k] ?? v}`),
    },
    {
      heading: 'Transaction details',
      lines: [`Reference: ${inv.reference}`, `Amount: ${money(inv.amount, inv.currency ?? undefined)}`, `Investment plan: ${plan}`, `Payment method: ${paymentLabel(inv.method)}`, `Date: ${new Date().toISOString().slice(0, 10)}`],
    },
    {
      heading: 'Acknowledgements given by the investor',
      lines: [
        '[x] I have read and accept the Investment Agreement.',
        '[x] I have read and accept the Age and Authority Acknowledgment Clause.',
        '[x] I confirm that I am 18 years of age or older.',
        '[x] I have read and understand the General Investment Risk Disclosure; investing involves risk, including loss of capital.',
        '[x] The information I provided is accurate and complete.',
      ],
    },
    { heading: A.exTitle, lines: A.ex },
    {
      heading: 'Electronic signature',
      lines: [
        `Signed electronically by: ${inv.legal?.signatureName}`,
        `Signed at: ${inv.legal?.acceptedAt?.toISOString() ?? ''}   IP: ${inv.legal?.ip ?? 'n/a'}`,
      ],
    },
  ]);
  const stored = saveBuffer('agreements', `${inv.reference}.pdf`, pdfBytes);
  const doc = await InvestorDocument.create({
    title: `Investment Agreement ${inv.reference}`,
    category: 'Agreement',
    kind: 'agreement',
    user: user._id,
    filePath: stored,
    originalName: `Investment-Agreement-${inv.reference}.pdf`,
    mimeType: 'application/pdf',
    size: pdfBytes.byteLength,
    data: Buffer.from(pdfBytes), // database copy: the PDF survives even if the host wipes its disk on redeploy
  });
  inv.agreement = doc._id;
  await inv.save();

  // 3) welcome email (with a set-password link for brand-new accounts)
  let setup = '';
  if (!user.passwordHash) {
    const t = createOneTimeToken();
    user.setupTokenHash = t.hash;
    user.setupTokenExpires = t.expires;
    await user.save();
    const link = `${env.WEB_URL}/set-password?email=${encodeURIComponent(email)}&token=${t.token}&id=${encodeURIComponent(user.investorId ?? '')}`;
    setup = `<p>Your private investor portal is ready. Create your password to sign in (link valid for 48 hours):</p>${button(link, 'Create my password')}`;
    // Brand-new sign-up: a separate welcome email (the CEO's letter, the investor ID and the link to create the password)
    if (createdNow) {
      await sendMail({
        to: email,
        subject: 'Welcome to Solara Global',
        html: emailLayout(
          'Welcome to Solara Global',
          `${welcomeLetterHtml(true)}<p>Hello ${escHtml(inv.investor?.fullName ?? 'Investor')}, your private investor account has been created. Your investor ID is <strong>${user.investorId}</strong>.</p>
           <p>Create your password to sign in to your investor portal (link valid for 48 hours):</p>${button(link, 'Create my password')}
           <p>If you have any question, reply to this email or write to ${escHtml(env.SUPPORT_EMAIL || 'customerservice@solaraglobal.us')}.</p>`,
        ),
        text: `Welcome to Solara Global. Your investor ID is ${user.investorId}. Create your password: ${link}`,
      });
    }
  } else {
    setup = `<p>This investment has been added to your existing portal account.</p>${button(`${env.WEB_URL}/login`, 'Sign in to the portal')}`;
  }
  await sendMail({
    to: email,
    subject: `Investment registered: ${inv.reference}`,
    html: emailLayout(
      'Thank you for investing with Solara Global',
      `<p>Hello ${inv.investor?.fullName}, we have registered your investment of <strong>${money(inv.amount, inv.currency ?? undefined)}</strong> (reference <strong>${inv.reference}</strong>, payment method: ${paymentLabel(inv.method)}).</p>
       <p>Your account stays in <strong>processing</strong> status, with limited access, until your payment is confirmed. Please complete your payment with the details below and quote your reference <strong>${inv.reference}</strong>.</p>${instructionsEmailHtml(inv.method)}${setup}
       <p>You will receive a confirmation email once your payment has been received and verified.</p>
       <p>Your investor ID is <strong>${user.investorId}</strong>. Your signed agreement is available under “Signed Agreements” in your portal.</p>`,
    ),
  });
  const notify = env.ADMIN_NOTIFY_EMAIL || env.SUPPORT_EMAIL;
  if (notify) {
    await sendMail({
      to: notify,
      subject: `New investment ${inv.reference}: ${money(inv.amount, inv.currency ?? undefined)} (${paymentLabel(inv.method)})`,
      html: emailLayout('New investment awaiting payment', `<p>${inv.investor?.fullName} (${email}) registered ${money(inv.amount, inv.currency ?? undefined)} · plan ${plan} · ${paymentLabel(inv.method)}.</p><p>The signed investment agreement is attached to this email (it is also in Admin → View Transactions → Agreement).</p><p>The investor has received the payment instructions automatically. When the money arrives, confirm the payment in Admin → View Transactions.</p>`),
      attachments: [{ filename: `Investment-Agreement-${inv.reference}.pdf`, content: Buffer.from(pdfBytes) }],
    });
  }
  return inv;
}

/**
 * STEP 2: an admin confirms the money has arrived. Starts the plan: start date = today,
 * payout date = start date + plan months. Atomic, so it only ever happens once.
 */
export async function confirmPayment(investmentId: string, opts: { receivedAmount?: number; adminEmail?: string } = {}) {
  const now = new Date();
  const existing = await Investment.findById(investmentId);
  if (!existing || existing.status === 'paid') return existing;
  const months = existing.plan?.months ?? 0;
  const requested = existing.amount;
  const received = typeof opts.receivedAmount === 'number' ? Math.round(opts.receivedAmount * 100) / 100 : requested;
  const adjusted = received !== requested;
  const inv = await Investment.findOneAndUpdate(
    { _id: investmentId, status: { $in: ['pending', 'failed'] } },
    {
      $set: {
        status: 'paid',
        paidAt: now,
        startDate: now,
        // the plan runs on the money that really arrived
        amount: received,
        receivedAmount: received,
        confirmedBy: opts.adminEmail,
        ...(adjusted ? { requestedAmount: requested } : {}),
        ...(months ? { payoutDate: addMonths(now, months) } : {}),
      },
    },
    { new: true },
  );
  if (!inv) return Investment.findById(investmentId);
  const email = (inv.investor?.email ?? '').toLowerCase();
  const pct = typeof inv.plan?.percentage === 'number' ? inv.plan.percentage : undefined;
  await sendMail({
    to: email,
    subject: `Payment confirmed: ${inv.reference}`,
    html: emailLayout(
      'Your payment is confirmed',
      `<p>Hello ${inv.investor?.fullName}, we have confirmed your payment of <strong>${money(inv.amount, inv.currency ?? undefined)}</strong> (reference ${inv.reference}).</p>
       ${adjusted ? `<p>Please note: you registered ${money(requested, inv.currency ?? undefined)}, but the amount we received was <strong>${money(received, inv.currency ?? undefined)}</strong>. Your investment and your return are calculated on the amount received. If you believe this is a mistake, please reply to this email.</p>` : ''}
       ${pct !== undefined && inv.plan?.months ? `<p>Plan: ${inv.plan.months} months at ${pct}%. Expected total return: <strong>${money(totalReturn(inv.amount, pct), inv.currency ?? undefined)}</strong>.</p>` : ''}
       ${button(`${env.WEB_URL}/login`, 'Open my investor portal')}`,
    ),
  });
  return inv;
}
