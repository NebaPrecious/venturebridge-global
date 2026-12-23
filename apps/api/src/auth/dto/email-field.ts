import { Transform } from 'class-transformer';
import { IsDefined, IsEmail, IsString, MaxLength } from 'class-validator';

function trimAndLowercase({ value }: { value: unknown }): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed.toLowerCase();
}

/** An email field: trimmed, lower-cased, required, at most 254 characters, valid format. */
export function EmailField(): PropertyDecorator {
  return (target: object, propertyKey: string | symbol): void => {
    Transform(trimAndLowercase)(target, propertyKey);
    IsDefined()(target, propertyKey);
    IsString()(target, propertyKey);
    MaxLength(254)(target, propertyKey);
    IsEmail()(target, propertyKey);
  };
}
