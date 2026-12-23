const API = process.env['MAILPIT_API_URL'] ?? 'http://localhost:8025';

/** Every address these tests sign up with ends with this, so teardown can remove exactly their emails. */
export const TEST_EMAIL_DOMAIN = '@e2e.example.com';

interface MessageSummary {
  ID: string;
}

/** A new address on the test domain, unique to this run. */
export function testEmail(label: string): string {
  const unique = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return `${label}-${unique}${TEST_EMAIL_DOMAIN}`;
}

/** Waits up to 15 s for the confirmation email to this address, and returns the link's path and query. */
export async function confirmationLink(to: string): Promise<string> {
  const deadline = Date.now() + 15_000;
  for (;;) {
    const search = await fetch(`${API}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const { messages } = (await search.json()) as { messages: MessageSummary[] };
    const first = messages[0];
    if (first) {
      const message = await fetch(`${API}/api/v1/message/${first.ID}`);
      const { Text } = (await message.json()) as { Text: string };
      const match = /https?:\/\/[^/\s]+(\/verify-email\?token=[A-Za-z0-9_-]{43})/.exec(Text);
      if (!match?.[1]) throw new Error('No confirmation link in the email');
      return match[1];
    }
    if (Date.now() > deadline) throw new Error(`No email reached ${to}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

/** Deletes only the messages sent to the test domain. */
export async function deleteTestEmails(): Promise<void> {
  await fetch(`${API}/api/v1/search?query=${encodeURIComponent(`to:${TEST_EMAIL_DOMAIN}`)}`, {
    method: 'DELETE',
  });
}
