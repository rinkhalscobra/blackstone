import { de, enUS, fr, it } from 'date-fns/locale';
import type { Language } from './translations';

export const dateLocales = { en: enUS, fr, de, it } satisfies Record<Language, unknown>;
