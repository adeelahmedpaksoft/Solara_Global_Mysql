/**
 * General Investment Risk Disclosure, one file per language (en, ar, ur, fr, es, pt, it).
 * The 22 numbered sections are always the same; parts group them as 1-3, 4-10, 11-17 and 18-22.
 * Paragraphs inside one section are separated by a blank line ("\n\n").
 *
 * ⚠️  Arabic and Urdu follow the client's PDFs (the Arabic PDF had broken "لا" letters, corrected here).
 *     English, French, Spanish, Portuguese and Italian were prepared from them. Have a lawyer approve every language before going live.
 */
export interface RiskDoc {
  dir: 'ltr' | 'rtl';
  title: string;
  company: string;
  lead: string;
  intro: string[];
  parts: [string, string, string, string];
  titles: string[];
  texts: string[];
  ackTitle: string;
  ack: string;
  /** Link to the client's own PDF, when there is one. */
  pdf?: { href: string; label: string };
}

export const PART_STARTS = [1, 4, 11, 18] as const;
