/**
 * Age and Authority Acknowledgment Clause (text supplied by the client in English, Dec 2026).
 * One file per language (en, ar, ur, fr, es, pt, it). The English text is the client's own; the other languages were
 * prepared from it: have a lawyer approve every language before going live.
 */
export interface AgeClauseDoc {
  dir: 'ltr' | 'rtl';
  title: string;
  /** The five paragraphs of the clause. */
  paras: string[];
}
