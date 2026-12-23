import { Inject, Injectable, Logger } from '@nestjs/common';
import { EMAIL_PROVIDER, type EmailProvider } from '../notifications/email/email-provider';
import { renderNewDeviceEmail } from '../notifications/email/templates/new-device.template';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NewDeviceAlertService {
  private readonly logger = new Logger(NewDeviceAlertService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(EMAIL_PROVIDER) private readonly emailProvider: EmailProvider,
  ) {}

  /** Called by the email job. Skips quietly if the member or session no longer exists. */
  async send(userId: string, sessionId: string): Promise<void> {
    const [user, session] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, fullName: true, locale: true },
      }),
      this.prisma.session.findFirst({
        where: { id: sessionId, subjectType: 'user', subjectId: userId },
        select: { createdAt: true },
      }),
    ]);
    if (!user || !session) {
      this.logger.debug({ message: '[NewDeviceAlertService.send] skipped', userId, sessionId });
      return;
    }
    const email = renderNewDeviceEmail({
      locale: user.locale,
      fullName: user.fullName,
      signedInAt: session.createdAt,
    });
    await this.emailProvider.send({ to: user.email, ...email });
    this.logger.log({ message: '[NewDeviceAlertService.send] sent', userId, sessionId });
  }
}
