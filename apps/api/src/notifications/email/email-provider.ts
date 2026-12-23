// The provider is chosen later; swap the implementation, not the callers.
export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailProvider {
  send(message: EmailMessage): Promise<{ providerMessageId: string }>;
}

/** Injection token for the configured EmailProvider. Local dev: SmtpEmailProvider → Mailpit. */
export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');
