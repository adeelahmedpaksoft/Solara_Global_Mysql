/**
 * ALL website copy lives here, so you can edit text without touching page code.
 * The structure mirrors the Smart+ sample site (hero → statement → 3-step plan → membership pillars →
 * "why be part of" → portal teaser → footer) but the wording is Solara Global's own.
 *
 * ⚠️  Replace everything marked PLACEHOLDER with the client's real information before going live.
 */

export const site = {
  name: 'Solara Global',
  tagline: 'Invest with clarity. Grow with the world.',
  description:
    'Global Real Estate Investments in established markets offering the potential for above average returns and secured by developed properties.',

  // Official e-mail addresses and phone / WhatsApp number (Google Voice number given by the client, Dec 2026).
  // Mr. Oscar will provide a second official address: add it to this list and it appears on every page.
  contact: {
    emails: ['info@solaraglobal.us'],
    phone: { display: '+1 (312) 291-1787', tel: '+13122911787', whatsapp: 'https://wa.me/13122911787' },
    // Business address, shown in the footer and on the Contact page.
    address: ['640 S Washington St, Suite 212', 'Naperville, IL 60540', 'USA'],
  },

  // Official social media pages
  social: {
    facebook: 'https://www.facebook.com/profile.php?id=61597121804728',
    instagram: 'https://www.instagram.com/solaraglobal.us/',
    linkedin: 'https://www.linkedin.com/company/solara-global',
    tiktok: 'https://www.tiktok.com/@solaraglobal.usa',
  },
};

/** Shown only if the API cannot be reached; the real value comes from MIN_INVESTMENT in apps/api/.env */
export const FALLBACK_MIN_INVESTMENT = 307;

/** Top navigation (matches the "Public Website" box in the flow diagram) */
export const nav = [
  { label: 'Home', href: '/' },
  { label: 'Project Solara', href: '/about' },
  { label: 'Our Portfolio', href: '/projects' },
  { label: 'Investment Overview', href: '/investment' },
  { label: 'FAQ', href: '/faq' },
  { label: 'Contact', href: '/contact' },
];

export const hero = {
  eyebrow: 'Solara Global',
  title: 'Invest with',
  accent: 'confidence',
  subtitle:
    'Join investors who follow every milestone, report and payment in one secure place. Invest online in minutes and track everything in your private portal.',
  image: '/hero/team.jpg', // replace this file (or change the path) to use another photo
};

/** Centered statement under the hero (like "We are a global Financial Transformation Company…") */
export const statement = {
  before: 'We are a ',
  highlight: 'global investment project',
  after:
    ' built on transparent reporting, secure payments and long-term growth, giving every investor a clear view of where their capital works.',
};

/** The three-step plan (like "Learn · Grow · Diversify") */
export const plan = {
  title: 'Your Investment Journey',
  intro: 'It consists of three simple steps designed to give you confidence from the first payment to every future update.',
  steps: [
    {
      title: 'Invest securely',
      text: 'Choose your amount and investment plan, confirm the legal terms and select your payment method. No paperwork, no waiting.',
    },
    {
      title: 'Follow your investment',
      text: 'Your private investor portal is created as soon as you register, with your investment summary, payment history and signed agreement.',
    },
    {
      title: 'Stay informed as it grows',
      text: 'Receive private project updates, quarterly reports and documents directly in your portal, as soon as they are published.',
    },
  ],
};

/** Dark section with three expandable pillars (like Smart+ Academy / Key / Innovator) */
export const pillars = {
  title: 'Start your investment with Solara Global',
  highlight: 'Solara Global',
  items: [
    {
      name: 'Portal',
      tag: 'TRACK',
      line: 'Your investment, always in view',
      color: 'text-emerald-400',
      ring: 'border-emerald-400 text-emerald-400',
      detail:
        'A private dashboard with your investment summary, payment history and account details, available on web, iOS and Android.',
    },
    {
      name: 'Reports',
      tag: 'UNDERSTAND',
      line: 'Regular, clear reporting',
      color: 'text-gold-400',
      ring: 'border-gold-400 text-gold-400',
      detail: 'Quarterly reports and private project updates published by the team, so you always know how the project is progressing.',
    },
    {
      name: 'Vault',
      tag: 'PROTECT',
      line: 'Documents stored securely',
      color: 'text-sky-300',
      ring: 'border-sky-300 text-sky-300',
      detail:
        'Your signed agreements and investor documents are stored privately and are only ever visible to you and the Solara Global team.',
    },
  ],
};

/** "Why be part of …?" */
export const why = {
  title: 'Why invest with Solara Global?',
  subtitle: 'Your capital, our commitment.',
  items: [
    { title: 'International presence', text: 'A project with a global outlook and an international investor community.' },
    { title: 'Transparent reporting', text: 'Quarterly reports and private updates, so nothing is hidden from view.' },
    { title: 'Secure payments', text: 'Payments are managed securely and we never see or store your payment details.' },
    { title: 'Private investor portal', text: 'Your own account, created automatically, available on web and mobile.' },
    { title: 'Signed agreements, stored safely', text: 'Every investment generates a signed agreement kept in your personal document vault.' },
    { title: 'Dedicated support', text: 'Questions about your investment? Our team is one message away.' },
  ],
};

/** Teaser for the private portal (replaces the Smart+ blog block; we do not invent news) */
export const portalTeaser = {
  title: 'Inside the investor portal',
  subtitle: 'What every investor gets access to after investing.',
  items: [
    { title: 'Project updates', text: 'Private news and milestones from the project team.' },
    { title: 'Quarterly reports', text: 'Download every report in one place.' },
    { title: 'Referral program', text: 'Share your personal referral code and follow the investors who join with it.' },
  ],
};

export const about = {
  title: 'Project Solara',
  lead: 'Global Real Estate Investments in established markets offering the potential for above average returns and secured by developed properties.',
  sections: [
    {
      title: 'Our focus',
      text: 'Our platform connects domestic and international investors with carefully selected real estate investment opportunities in established and emerging markets.',
    },
    {
      title: 'What we invest in',
      text: 'We focus on residential, commercial, and multifamily developments designed to generate attractive risk-adjusted returns through strategic acquisitions, development, and asset improvement.',
    },
    {
      title: 'How we work',
      text: 'Investors receive transparent financial reporting and project updates, and find their investment details and signed agreement in their private portal.',
    },
  ],
  values: [
    { title: 'Transparency', text: 'Clear reporting and honest communication.' },
    { title: 'Integrity', text: 'We do what we say, and document it.' },
    { title: 'Long-term thinking', text: 'Decisions made for lasting value.' },
    { title: 'Global outlook', text: 'An international team and investor base.' },
  ],
};

/** Investment Overview page. The minimum investment is read live from the API (MIN_INVESTMENT in apps/api/.env). */
export const overview = {
  title: 'Investment overview',
  lead: 'Global Opportunities. Strategic Investments. Lasting Value.',
  intro:
    'Our platform connects domestic and international investors with carefully selected real estate investment opportunities in established and emerging markets. We focus on residential, commercial, and multifamily developments designed to generate attractive risk-adjusted returns through strategic acquisitions, development, and asset improvement.',
  highlightsTitle: 'Investment Highlights',
  highlights: [
    'Flexible investment amounts and participation options.',
    'Transparent financial reporting and project updates.',
    'Opportunities for short-term and long-term capital growth.',
    'Accessible investment participation for investors worldwide.',
  ],
  paymentsTitle: 'Flexible Payment Options',
  paymentsIntro:
    'Our platform is designed to accommodate investors through multiple funding methods, subject to availability and regulatory requirements:',
  payments: [
    'Domestic and international wire transfers',
    'Cryptocurrency, including Bitcoin, Ethereum and Tether stablecoin.',
    'Zelle',
  ],
  closing: 'Invest Globally. Build Wealth. Create Your Legacy.',
  termsTitle: 'Key terms',
  terms: [
    { label: 'Payment methods', value: 'Wire transfer, Cryptocurrency payment and Zelle' },
    { label: 'Currency', value: 'US dollars (USD)' },
    { label: 'Reporting', value: 'Quarterly reports plus private project updates' },
    { label: 'Investor access', value: 'Private portal created when you register; your account shows as processing until your payment is confirmed' },
    { label: 'Agreement', value: 'Electronically signed at checkout and stored in your portal' },
    { label: 'Support', value: 'Direct contact with the Solara Global team' },
  ],
  steps: [
    'Choose your investment amount',
    'Enter your investor details',
    'Review and accept the legal confirmations',
    'Receive your portal access by email',
  ],
  riskNote:
    'Investing involves risk, including the possible loss of capital. Past performance is not a guarantee of future results. Please read the Risk Disclosure before investing.',
};

export const faqs: { q: string; a: string; list?: string[] }[] = [
  {
    q: 'How do I invest?',
    a: 'Click “Invest Now”, choose your amount, fill in your details, accept the legal confirmations and choose a payment method. The whole process takes only a few minutes.',
  },
  {
    q: 'Which payment methods can I use?',
    a: 'You can pay with any of these methods:',
    list: [
      'Domestic and international wire transfers',
      'Cryptocurrency, including Bitcoin, Ethereum and Tether stablecoin.',
      'Zelle',
    ],
  },
  {
    q: 'When do I get access to the investor portal?',
    a: 'Upon registration you will receive limited access to your account including your investment amount. Your account will be processing until payment is confirmed.',
  },
  {
    q: 'Where can I find my agreement and documents?',
    a: 'In your portal: your signed agreements are stored under “Signed Agreements”.',
  },
  {
    q: 'How often will I receive updates?',
    a: 'Private project updates are posted as they happen and quarterly reports are published each quarter. You will find them all in the portal.',
  },
  {
    q: 'Is my information secure?',
    a: 'Payments are managed securely and we never see or store your payment details. Portal access is protected by your password, and documents are only visible to you.',
  },
  {
    q: 'Can I invest more than once?',
    a: 'Yes. Use the same email address and the new investment is added to your existing portal account.',
  },
  {
    q: 'What is the minimum investment?',
    a: 'The minimum amount is shown on the Investment Overview page and in the checkout.',
  },
];

export const legalPages: Record<string, { title: string; body: string[] }> = {
  terms: {
    title: 'Terms of Investment',
    body: [
      'TEMPLATE: replace this text with the terms approved by the Company’s legal counsel.',
      'By investing you confirm that you have read and agree to these terms, that you are legally able to enter into this agreement, and that the information you provide is accurate and complete.',
      'Describe here: the nature of the investment, how funds are used, investor rights, reporting commitments, fees (if any), transfer and exit conditions, governing law and dispute resolution.',
    ],
  },
  risk: {
    title: 'Risk Disclosure',
    body: [
      'TEMPLATE: replace this text with the risk disclosure approved by the Company’s legal counsel.',
      'Investing involves risk, including the possible loss of some or all of the capital invested. Returns are not guaranteed and past performance is not a reliable indicator of future results.',
      'List the specific risks of the project here: market, operational, regulatory, liquidity and currency risks.',
    ],
  },
  agreement: {
    title: 'Investment Agreement',
    body: ['The Standard Investment Agreement is shown on this page.'],
  },
  'age-authority': {
    title: 'Age and Authority Acknowledgment Clause',
    body: ['The Age and Authority Acknowledgment Clause is shown on this page.'],
  },
  privacy: {
    title: 'Privacy Notice',
    body: [
      'TEMPLATE: replace this text with the privacy notice approved by the Company’s legal counsel.',
      'We collect the personal information you give us when you invest or contact us (name, email, phone, address) to process your investment, create your portal account, meet legal obligations and communicate with you.',
      'We do not store your card or bank account details. You can contact us to access, correct or delete your personal data.',
    ],
  },
};
