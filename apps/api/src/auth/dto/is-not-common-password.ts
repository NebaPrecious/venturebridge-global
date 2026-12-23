import { registerDecorator, type ValidationOptions } from 'class-validator';
import { isCommonPassword } from '../password-policy';

/** Refuses passwords from the bundled common-password list. Reported as the field code `common`. */
export function IsNotCommonPassword(options?: ValidationOptions): PropertyDecorator {
  return (target: object, propertyName: string | symbol): void => {
    registerDecorator({
      name: 'notCommonPassword',
      target: target.constructor,
      propertyName: String(propertyName),
      ...(options ? { options } : {}),
      validator: {
        validate(value: unknown): boolean {
          return typeof value !== 'string' || !isCommonPassword(value);
        },
      },
    });
  };
}
