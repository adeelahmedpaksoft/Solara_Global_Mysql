import type { AgeClauseDoc } from './types';
import { en } from './en';
import { ar } from './ar';
import { ur } from './ur';
import { fr } from './fr';
import { es } from './es';
import { pt } from './pt';
import { it } from './it';

export const AGE_CLAUSE_DOCS: Record<string, AgeClauseDoc> = { en, ar, ur, fr, es, pt, it };
export type { AgeClauseDoc } from './types';
