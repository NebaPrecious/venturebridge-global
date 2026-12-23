import type { Locale } from '@vb/shared-types';
import { emailText } from '../email-copy';
import { renderLayout } from '../email-layout';

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/** The confirmation email sent after sign-up and on resend. */
export function renderVerifyEmail(input: {
  locale: Locale;
  fullName: string;
  link: string;
  validHours: number;
}): RenderedEmail {
  const { locale, fullName, link, validHours } = input;
  const t = (key: string, params?: Record<string, string | number>): string =>
    emailText(locale, `email.verifyEmail.${key}`, params);

  const { html, text } = renderLayout({
    locale,
    preheader: t('preheader'),
    blocks: [
      { kind: 'paragraph', text: t('greeting', { name: fullName }) },
      { kind: 'paragraph', text: t('intro') },
      { kind: 'button', label: t('button'), href: link },
      { kind: 'muted', text: t('linkHelp'), htmlOnly: true },
      { kind: 'link', href: link, htmlOnly: true },
      { kind: 'muted', text: t('expiry', { hours: validHours }) },
      { kind: 'muted', text: t('ignore') },
    ],
  });
  return { subject: t('subject'), html, text };
}
