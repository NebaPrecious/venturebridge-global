import { en, fr, type TranslationTree } from '@vb/shared-i18n';
import type { Locale } from '@vb/shared-types';

const COPY: Record<Locale, TranslationTree> = { fr, en };

function lookup(tree: TranslationTree, key: string): string | undefined {
  let node: string | TranslationTree | undefined = tree;
  for (const part of key.split('.')) {
    if (node === undefined || typeof node === 'string') return undefined;
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

/**
 * Email copy from libs/shared/i18n (architecture invariant 14). Fills `{{param}}` placeholders.
 * Throws on a missing key or parameter so a broken email is never sent.
 */
export function emailText(
  locale: Locale,
  key: string,
  params: Readonly<Record<string, string | number>> = {},
): string {
  const template = lookup(COPY[locale], key);
  if (template === undefined) {
    throw new Error(`[emailText] missing ${locale} key ${key}`);
  }
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_match, name: string) => {
    const value = params[name];
    if (value === undefined) {
      throw new Error(`[emailText] missing param ${name} for ${key}`);
    }
    return String(value);
  });
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}
