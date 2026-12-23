import type { ResendVerificationRequest } from '@vb/shared-types';
import { EmailField } from './email-field';

export class ResendVerificationDto implements ResendVerificationRequest {
  @EmailField()
  readonly email!: string;
}
