import type { VerifyEmailRequest } from '@vb/shared-types';
import { IsDefined, IsString, Matches } from 'class-validator';
import { RAW_TOKEN_PATTERN } from '../email-tokens';

export class VerifyEmailDto implements VerifyEmailRequest {
  @IsDefined()
  @IsString()
  @Matches(RAW_TOKEN_PATTERN)
  readonly token!: string;
}
