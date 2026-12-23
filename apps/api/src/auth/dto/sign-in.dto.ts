import type { SignInRequest } from '@vb/shared-types';
import { IsDefined, IsString, MaxLength } from 'class-validator';
import { PASSWORD_MAX_LENGTH } from '../password-policy';
import { EmailField } from './email-field';

/** No minimum length or common-password check here, so a password set under older rules still works. */
export class SignInDto implements SignInRequest {
  @EmailField()
  readonly email!: string;

  @IsDefined()
  @IsString()
  @MaxLength(PASSWORD_MAX_LENGTH)
  readonly password!: string;
}
