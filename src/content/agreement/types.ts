/**
 * Standard Investment Agreement in 7 languages (en, ar, ur, fr, es, pt, it), from the client's PDFs.
 * 24 numbered sections in 4 articles (6 each) + Schedule A (table) + execution block.
 * Minor typos in the English PDF were corrected (see the hand-over notes); legal review is still recommended.
 */
export interface AgreementDoc {
  dir: 'ltr' | 'rtl';
  title: string;
  sub: string;
  intro: string;
  recTitle: string;
  rec: string;
  articles: { title: string; sections: { n: number; title: string; text: string }[] }[];
  schTitle: string;
  rows: [string, string][];
  exTitle: string;
  ex: string[];
  investor: string;
  sig: string;
}
