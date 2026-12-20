import type { RiskDoc } from './types';
import { en } from './en';
import { ar } from './ar';
import { ur } from './ur';
import { fr } from './fr';
import { es } from './es';
import { pt } from './pt';
import { it } from './it';

export const RISK_DOCS: Record<string, RiskDoc> = { en, ar, ur, fr, es, pt, it };
export { PART_STARTS } from './types';
export type { RiskDoc } from './types';
