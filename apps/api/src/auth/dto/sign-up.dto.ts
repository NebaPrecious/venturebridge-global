import { CAMEROON_PHONE_PATTERN, normaliseCameroonPhone } from '@vb/shared-util';
import { LOCALES, type Locale, MEMBER_ROLES, type MemberRole, type SignUpRequest } from '@vb/shared-types';
import { Transform } from 'class-transformer';
import { IsDefined, IsIn, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../password-policy';
import { EmailField } from './email-field';
import { IsNotCommonPassword } from './is-not-common-password';

/** Empty strings count as missing, so they report `required`. */
function blankToUndefined(value: unknown): unknown {
  return typeof value === 'string' && value.trim() === '' ? undefined : value;
}

function trimAndCollapse({ value }: { value: unknown }): unknown {
  const v = blankToUndefined(value);
  return typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : v;
}

/** A number that cannot be normalised is kept as typed, so the pattern check reports `invalid`. */
function toE164({ value }: { value: unknown }): unknown {
  const v = blankToUndefined(value);
  return typeof v === 'string' ? (normaliseCameroonPhone(v) ?? v) : v;
}

export class SignUpDto implements SignUpRequest {
  @IsDefined()
  @IsIn(MEMBER_ROLES)
  readonly role!: MemberRole;

  @Transform(trimAndCollapse)
  @IsDefined()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  readonly fullName!: string;

  @EmailField()
  readonly email!: string;

  @Transform(toE164)
  @IsDefined()
  @IsString()
  @Matches(CAMEROON_PHONE_PATTERN)
  readonly phone!: string;

  @Transform(({ value }: { value: unknown }) => (value === '' ? undefined : value))
  @IsDefined()
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxLength(PASSWORD_MAX_LENGTH)
  @IsNotCommonPassword()
  readonly password!: string;

  @IsDefined()
  @IsIn(LOCALES)
  readonly locale!: Locale;
}
