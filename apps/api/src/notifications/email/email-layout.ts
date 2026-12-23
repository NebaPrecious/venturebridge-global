import type { Locale } from '@vb/shared-types';
import { emailText, escapeHtml } from './email-copy';

/**
 * Light-mode token values from libs/ui/src/styles/_tokens.scss. Email clients cannot read CSS variables,
 * so the values are copied here; email-layout.spec.ts fails if they drift from the tokens.
 */
export const EMAIL_COLOURS = {
  background: '#f7f5f0',
  surface: '#ffffff',
  border: '#e3dfd5',
  'text-primary': '#1c2430',
  'text-muted': '#5f6875',
  primary: '#0b1f3a',
  'primary-foreground': '#ffffff',
  inverse: '#0b1f3a',
  'inverse-foreground': '#ffffff',
} as const;

const C = EMAIL_COLOURS;
const SANS = 'Arial, Helvetica, sans-serif';
const SERIF = "Georgia, 'Times New Roman', serif";

export type EmailBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'muted'; text: string; htmlOnly?: boolean }
  | { kind: 'button'; label: string; href: string }
  | { kind: 'link'; href: string; htmlOnly?: boolean };

function blockHtml(block: EmailBlock): string {
  switch (block.kind) {
    case 'paragraph':
      return `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:${C['text-primary']};">${escapeHtml(block.text)}</p>`;
    case 'muted':
      return `<p style="margin:0 0 16px;font-size:14px;line-height:20px;color:${C['text-muted']};">${escapeHtml(block.text)}</p>`;
    case 'button':
      return (
        `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr>` +
        `<td style="border-radius:10px;background:${C.primary};">` +
        `<a href="${escapeHtml(block.href)}" style="display:inline-block;padding:14px 24px;min-height:16px;font-family:${SANS};font-size:16px;line-height:16px;font-weight:bold;color:${C['primary-foreground']};text-decoration:none;border-radius:10px;">${escapeHtml(block.label)}</a>` +
        `</td></tr></table>`
      );
    case 'link':
      return `<p style="margin:0 0 16px;font-size:14px;line-height:20px;word-break:break-all;color:${C['text-primary']};">${escapeHtml(block.href)}</p>`;
  }
}

function blockText(block: EmailBlock): string {
  switch (block.kind) {
    case 'paragraph':
    case 'muted':
      return block.text;
    case 'button':
      return `${block.label}\n${block.href}`;
    case 'link':
      return block.href;
  }
}

/** Blocks marked htmlOnly are left out of the plain-text version, where the button already shows the link. */

/** The branded layout shared by every email: navy band, white card, signature and footer. */
export function renderLayout(input: { locale: Locale; preheader: string; blocks: readonly EmailBlock[] }): {
  html: string;
  text: string;
} {
  const { locale, preheader, blocks } = input;
  const appName = emailText(locale, 'app.name');
  const signature = emailText(locale, 'email.common.signature');
  const automated = emailText(locale, 'email.common.automated');

  const html =
    `<!DOCTYPE html><html lang="${locale}"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(appName)}</title></head>` +
    `<body style="margin:0;padding:0;background:${C.background};">` +
    `<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</span>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.background};"><tr><td align="center" style="padding:24px 12px;">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:${SANS};">` +
    `<tr><td style="background:${C.inverse};padding:20px 24px;border-radius:10px 10px 0 0;font-family:${SERIF};font-size:22px;line-height:28px;color:${C['inverse-foreground']};">${escapeHtml(appName)}</td></tr>` +
    `<tr><td style="background:${C.surface};border:1px solid ${C.border};border-top:0;border-radius:0 0 10px 10px;padding:28px 24px;">` +
    blocks.map(blockHtml).join('') +
    `<p style="margin:24px 0 0;font-size:16px;line-height:24px;color:${C['text-primary']};">${escapeHtml(signature)}</p>` +
    `</td></tr>` +
    `<tr><td style="padding:16px 24px;font-size:12px;line-height:18px;color:${C['text-muted']};text-align:center;">${escapeHtml(automated)}</td></tr>` +
    `</table></td></tr></table></body></html>`;

  const textBlocks = blocks.filter((block) => !('htmlOnly' in block && block.htmlOnly));
  const text = [...textBlocks.map(blockText), signature, '', automated]
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n');

  return { html, text };
}
