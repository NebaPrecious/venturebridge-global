import type { Locale } from '@vb/shared-types';
import { formatDateTime } from '@vb/shared-util';
import { emailText } from '../email-copy';
import { renderLayout } from '../email-layout';
import type { RenderedEmail } from './verify-email.template';

/** Sent when an account is signed in to from a device it has never used. */
export function renderNewDeviceEmail(input: {
  locale: Locale;
  fullName: string;
  signedInAt: Date;
}): RenderedEmail {
  const { locale, fullName, signedInAt } = input;
  const t = (key: string, params?: Record<string, string | number>): string =>
    emailText(locale, `email.newDevice.${key}`, params);

  const { html, text } = renderLayout({
    locale,
    preheader: t('preheader'),
    blocks: [
      { kind: 'paragraph', text: t('greeting', { name: fullName }) },
      { kind: 'paragraph', text: t('intro', { when: formatDateTime(signedInAt, locale) }) },
      { kind: 'paragraph', text: t('ifYou') },
      { kind: 'paragraph', text: t('ifNotYou') },
    ],
  });
  return { subject: t('subject'), html, text };
}
