import { Module } from '@nestjs/common';
import { EMAIL_PROVIDER } from './email/email-provider';
import { SmtpEmailProvider } from './email/smtp-email-provider';

/** Email rendering and sending. In-app notifications arrive in Unit 15. */
@Module({
  providers: [SmtpEmailProvider, { provide: EMAIL_PROVIDER, useExisting: SmtpEmailProvider }],
  exports: [EMAIL_PROVIDER],
})
export class NotificationsModule {}
