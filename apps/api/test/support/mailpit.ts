import { TEST_EMAIL_DOMAIN } from '../factories/sign-up.factory';

const API = process.env['MAILPIT_API_URL'] ?? 'http://localhost:8025';

interface MessageSummary {
  ID: string;
  Created: string;
}

export interface ReceivedEmail {
  subject: string;
  html: string;
  text: string;
}

async function search(to: string): Promise<MessageSummary[]> {
  const res = await fetch(`${API}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
  const body = (await res.json()) as { messages: MessageSummary[] };
  return body.messages;
}

/** Every email sent to this address so far, newest first. */
export async function emailsTo(to: string): Promise<ReceivedEmail[]> {
  const found = await search(to);
  return Promise.all(
    found.map(async ({ ID }) => {
      const res = await fetch(`${API}/api/v1/message/${ID}`);
      const body = (await res.json()) as { Subject: string; HTML: string; Text: string };
      return { subject: body.Subject, html: body.HTML, text: body.Text };
    }),
  );
}

/** Waits up to 10 s until `count` emails have reached this address. */
export async function waitForEmails(to: string, count = 1): Promise<ReceivedEmail[]> {
  const deadline = Date.now() + 10_000;
  for (;;) {
    const emails = await emailsTo(to);
    if (emails.length >= count) return emails;
    if (Date.now() > deadline)
      throw new Error(`Expected ${String(count)} email(s), got ${String(emails.length)}`);
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

/** The token from the link in an email. */
export function tokenFrom(email: ReceivedEmail): string {
  const match = /verify-email\?token=([A-Za-z0-9_-]{43})/.exec(email.text);
  if (!match?.[1]) throw new Error('No confirmation link in the email');
  return match[1];
}

/** Removes only the messages the e2e tests sent; development emails are kept. */
export async function deleteTestEmails(): Promise<void> {
  await fetch(`${API}/api/v1/search?query=${encodeURIComponent(`to:${TEST_EMAIL_DOMAIN}`)}`, {
    method: 'DELETE',
  });
}
