import { faqs, overview, site } from '@/content/site';

/**
 * Backend of the website's AI assistant (POST /ask).
 *  - With ANTHROPIC_API_KEY set (Vercel → Environment Variables) it answers with Claude, grounded only on the
 *    facts below.
 *  - Without a key it still works: it finds the best matching answer in the FAQ and platform facts.
 */
export const dynamic = 'force-dynamic';

type Msg = { role: 'user' | 'assistant'; content: string };
interface Cfg { minInvestment: number; plans: { months: number; percentage: number }[]; paymentMethods: { label: string }[] }

async function loadConfig(): Promise<Cfg | null> {
  try {
    const r = await fetch(`${process.env.API_URL || 'http://localhost:4000'}/api/checkout/config`, { signal: AbortSignal.timeout(4000), cache: 'no-store' });
    return r.ok ? ((await r.json()) as Cfg) : null;
  } catch {
    return null;
  }
}

function facts(cfg: Cfg | null) {
  const out: { topic: string; text: string }[] = [];
  const email = site.contact.emails.join(' or ');
  out.push({ topic: 'minimum investment amount smallest least start', text: `The minimum investment is $${cfg?.minInvestment ?? 507} USD.` });
  if (cfg?.plans.length)
    out.push({
      topic: 'plan plans percentage return returns months duration term profit interest long',
      text: `Investment plans: ${cfg.plans.map((p) => `${p.months} months at ${p.percentage}% total return`).join('; ')}. The longer the investment, the bigger the return. Returns are not guaranteed and investing involves risk, including the possible loss of capital.`,
    });
  out.push({ topic: 'payment pay methods wire crypto bitcoin zelle transfer', text: `Payment methods: ${overview.payments.join(' ')}` });
  out.push({ topic: 'what is solara project about real estate invest company', text: overview.intro });
  out.push({ topic: 'highlights benefits why advantages', text: `Investment highlights: ${overview.highlights.join(' ')}` });
  out.push({ topic: 'contact email support help reach phone address', text: `You can reach the Solara Global team at ${email}, or use the Contact page. Our business address is ${site.contact.address.join(', ')}. Our team will reply as soon as possible.` });
  out.push({ topic: 'referral refer friend code bonus program share', text: 'Every investor has a personal referral code and link in the Referral Program section of the investor portal. You can follow the investors who join with it there.' });
  out.push({ topic: 'login password forgot reset locked lock account failed attempts', text: 'Sign in with “Investor login”. After 3 failed attempts the account is locked for 20 minutes; afterwards you enter the email connected to your account and we send a link to set up a new password. Passwords need upper-case and lower-case letters and a number.' });
  out.push({ topic: 'investor id number unique portal dashboard', text: 'After you register, your private portal shows your unique investor ID, your investment summary (amount, percentage, months and total return), payment history, project updates, quarterly reports and signed agreements.' });
  for (const f of faqs) out.push({ topic: f.q, text: `${f.a}${f.list ? ' ' + f.list.join(' ') : ''}` });
  return out;
}

const STOP = new Set('the a an is are do does can i you to of for in on my me how what when where which and or it be with at by we our your'.split(' '));
const tokens = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)).map((w) => w.replace(/s$/, ''));

function keywordAnswer(question: string, cfg: Cfg | null) {
  const q = new Set(tokens(question));
  let best: { score: number; text: string } = { score: 0, text: '' };
  for (const f of facts(cfg)) {
    const t = tokens(f.topic + ' ' + f.text.slice(0, 160));
    const score = t.reduce((n, w) => n + (q.has(w) ? 1 : 0), 0) + tokens(f.topic).reduce((n, w) => n + (q.has(w) ? 2 : 0), 0);
    if (score > best.score) best = { score, text: f.text };
  }
  if (best.score >= 2) return best.text;
  return `I’m not sure about that one. Please email our team at ${site.contact.emails[0]} and they will be glad to help. You can also ask me about the minimum investment, plans, payment methods, the investor portal or referrals.`;
}

const LANG_NAMES: Record<string, string> = { ar: 'Arabic', fr: 'French', es: 'Spanish', pt: 'Portuguese', it: 'Italian', ur: 'Urdu', en: 'English' };

/**
 * Translates text. Uses the official Google Cloud Translation API when GOOGLE_TRANSLATE_API_KEY is set,
 * otherwise Google's free public translate endpoint. If anything fails, the original text is returned.
 */
async function translate(text: string, to: string, from = 'auto'): Promise<string> {
  try {
    if (process.env.GOOGLE_TRANSLATE_API_KEY) {
      const r = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${process.env.GOOGLE_TRANSLATE_API_KEY}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ q: text, target: to, ...(from !== 'auto' ? { source: from } : {}), format: 'text' }),
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) {
        const d = (await r.json()) as { data?: { translations?: { translatedText: string }[] } };
        const t = d.data?.translations?.[0]?.translatedText;
        if (t) return t;
      }
      return text;
    }
    const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return text;
    const d = (await r.json()) as [string, unknown][][];
    const t = (d[0] ?? []).map((x) => x[0]).join('');
    return t || text;
  } catch {
    return text;
  }
}

const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 25;
}

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (limited(ip)) return Response.json({ reply: 'You are sending messages very quickly. Please wait a few minutes and try again.' }, { status: 429 });

  let messages: Msg[] = [];
  let lang = 'en';
  try {
    const body = await req.json();
    if (typeof body?.lang === 'string' && body.lang in LANG_NAMES) lang = body.lang;
    messages = (Array.isArray(body?.messages) ? body.messages : [])
      .filter((m: Msg) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string')
      .map((m: Msg) => ({ role: m.role, content: m.content.slice(0, 1000) }))
      .slice(-8);
  } catch { /* handled below */ }
  const last = [...messages].reverse().find((m) => m.role === 'user');
  if (!last) return Response.json({ reply: 'Ask me anything about the Solara Global investment platform.' });

  const cfg = await loadConfig();
  const reply = async (text: string) => Response.json({ reply: lang === 'en' ? text : await translate(text, lang, 'en') });

  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const system = `You are the Solara Global website assistant. Answer visitors' questions about the Solara Global real estate investment platform, using ONLY the facts below. Be friendly and concise (at most 4 short sentences). Always reply in ${LANG_NAMES[lang]}. Never promise or guarantee returns, never give personal financial, legal or tax advice, and never invent facts. If the answer is not in the facts, say you are not sure and point to ${site.contact.emails[0]}.\n\nFACTS:\n${facts(cfg).map((f) => `- ${f.text}`).join('\n')}`;
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5', max_tokens: 400, system, messages }),
        signal: AbortSignal.timeout(15000),
      });
      if (r.ok) {
        const data = (await r.json()) as { content?: { type: string; text?: string }[] };
        const text = data.content?.find((c) => c.type === 'text')?.text?.trim();
        if (text) return Response.json({ reply: text });
      }
    } catch { /* fall through to the built-in answers */ }
  }
  // built-in answers: understand the question in any language, answer in the chosen language
  const question = lang === 'en' ? last.content : await translate(last.content, 'en');
  return reply(keywordAnswer(question, cfg));
}
