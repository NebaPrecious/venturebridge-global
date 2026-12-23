import { Injectable } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { AppConfig } from '../../config/app-config';
import type { EmailMessage, EmailProvider } from './email-provider';

/** Sends through plain SMTP. Used locally with Mailpit; no authentication, no TLS. */
@Injectable()
export class SmtpEmailProvider implements EmailProvider {
  private readonly transport: Transporter;

  constructor(private readonly config: AppConfig) {
    this.transport = createTransport({ host: config.smtpHost, port: config.smtpPort, secure: false });
  }

  async send(message: EmailMessage): Promise<{ providerMessageId: string }> {
    const info = await this.transport.sendMail({
      from: this.config.emailFrom,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
    });
    return { providerMessageId: info.messageId };
  }
}
