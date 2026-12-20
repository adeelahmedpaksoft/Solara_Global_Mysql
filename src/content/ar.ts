import { about, faqs, overview, pillars, plan, portalTeaser, site } from './site';

/**
 * Arabic wording supplied by the client. When the visitor picks العربية, these texts replace the automatic
 * (Google) translation, so the client's exact words are shown. All other text is still translated automatically.
 *
 * Keys are the English texts (imported from site.ts, so they can never get out of sync) or an explicit id when the
 * same English text needs different Arabic in two places. Use them with <T>English text</T> or <T id="…">…</T>.
 *
 * Spelling note: the client wrote some words with ت instead of ث and without madda (استتمر، أفاق، أمنة).
 * They are written here in standard spelling (استثمر، آفاق، آمنة).
 */
export const AR: Record<string, string> = {
  // 6 · footer tagline
  [site.tagline]: 'استثمر نحو آفاق عالمية',

  // 22 · home page, trust strip under the hero buttons
  'hero.securePayments': 'حلول دفع آمنة وموثوقة',
  'Signed agreement included': 'الاتفاقيات الموقعة',

  // 21 · "Your Investment Journey" intro
  [plan.intro]: 'تتكون من ثلاث خطوات بسيطة مصممة لمنحك الثقة منذ أول دفعة وحتى كل تحديث مستقبلي.',

  // 19 / 20 · the three cards (names are set in PillarTitle below) and the first card's line
  [pillars.items[0].line]: 'استثماراتك واضحة في كل خطوة',

  // 18 · "Secure payments" card in the "Why invest" section
  'why.securePayments': 'أنظمة دفع آمنة',

  // 17 / 16 · investor-portal teaser, referral card
  [portalTeaser.items[2].title]: 'التوصيات والمكافآت',
  [portalTeaser.items[2].text]: 'شارك رمزك الشخصي الخاص بك وتابع المستثمرين الذين ينضمون من خلاله.',

  // 15 · Project Solara, "What we invest in"
  [about.sections[1].text]: 'نحن نركز على المشاريع السكنية والتجارية المصممة لتحقيق عوائد جذابة معدلة حسب المخاطر من خلال عمليات الاستحواذ الاستراتيجية والتطوير وتحسين الأصول.',

  // 14 · Investment overview, intro paragraph
  [overview.intro]: 'تربط منصتنا المستثمرين المحليين والدوليين بفرص استثمارية عقارية مختارة بعناية في الأسواق الراسخة والناشئة. نركز على المشاريع السكنية والتجارية متعددة الوحدات السكنية المصممة لتحقيق عوائد جذابة معدلة حسب المخاطر من خلال عمليات الاستحواذ الاستراتيجية والتطوير وتحسين الأصول.',

  // 13 · Investment highlights, first line (word "مشاركة" removed)
  [overview.highlights[0]]: 'مبالغ استثمار مرنة وخيارات متنوعة.',

  // 10 / 12 · payment options list (overview page and FAQ): Ethereum and Tether removed, Zelle added; PayPal removed Dec 2026
  [overview.payments[0]]: 'التحويلات البنكية المحلية والدولية',
  [overview.payments[1]]: 'العملات المشفرة، بما في ذلك البيتكوين والعملة الرقمية.',
  [overview.payments[2]]: 'زيل (Zelle)',

  // 11 · "Key terms", payment methods
  [overview.terms[0].value]: 'التحويل البنكي، والعملات الرقمية، وزيل (Zelle)',

  // 7 · checkout, payment method buttons (and the summary on the right)
  'Bank Wire': 'التحويل البنكي',
  'Cryptocurrency Payment': 'العملات الرقمية',
  Zelle: 'زيل (Zelle)',

  // 8 · checkout summary, "Plan" row
  'summary.plan': 'خطة الاستثمار',

  // 17/12/2026 round · portal wording supplied by the client
  'Website': 'موقع سولارا',
  'Payout date': 'تاريخ الاستلام',
  'Dashboard Overview': 'نظرة عامة',
  '$30 Referral Program': 'برنامج المكافآت 30 دولار',
  'Get $30 credited to your account, or sent by Zelle or crypto transfer, for every active investor you refer.': 'احصل على 30 دولارًا في حسابك، أو عبر تحويل زيل (Zelle) أو العملات الرقمية، مقابل كل مستثمر نشط تدعوه.',
  'Your referral code': 'رمزك الخاص',
  'Your referral link': 'رابطك الخاص',
  'Clients referred': 'العملاء',
  'Referral portal': 'بوابة',
  'No referrals yet': 'لا توجد دعوات حتى الآن',
  'Demo Investor': 'مستثمر',

  // 9 · checkout, referral code field label
  'checkout.referral': 'رمز العميل الخاص بك',
};

/** "Solara Portal / Reports / Vault" card titles: [coloured word, rest]. Arabic reads right to left. */
export const AR_PILLAR: Record<string, [string, string]> = {
  Portal: ['بوابة', 'سولارا'],
  Reports: ['تقارير', 'سولارا'],
  Vault: ['الخزينة الرقمية', ''],
};

// Make sure the FAQ list and the overview list stay in step (same Arabic for the same English line).
void faqs;
