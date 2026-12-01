import { translations, type Language } from './translations';
import { italianMessages } from './interfaceMessages';

export type TranslationParams = Record<string, string | number>;

function lookup(value: unknown, key: string): string | undefined {
  for (const part of key.split('.')) {
    if (!value || typeof value !== 'object' || !Object.prototype.hasOwnProperty.call(value, part)) return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return typeof value === 'string' && value.trim() ? value : undefined;
}

// Reuse existing translations when a shared component uses an English source message.
function sourceKeys(value: object, prefix = '', result = new Map<string, string>()) {
  for (const [key, entry] of Object.entries(value)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof entry === 'string') result.set(entry, fullKey);
    else if (entry && typeof entry === 'object') sourceKeys(entry, fullKey, result);
  }
  return result;
}

const englishKeys = sourceKeys(translations.en);

export function translate(language: Language, key: string, params: TranslationParams = {}): string {
  const sourceKey = englishKeys.get(key);
  const message = lookup(translations[language], key)
    ?? (language === 'it' ? italianMessages[key] : undefined)
    ?? (sourceKey ? lookup(translations[language], sourceKey) : undefined)
    ?? lookup(translations.en, key)
    ?? key;
  return message.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : placeholder,
  );
}
