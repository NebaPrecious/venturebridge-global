import type { FormGroup } from '@angular/forms';
import type { FieldErrors } from '../../core/http/api-error';

/** Puts the API's field errors on the matching controls, so they show like client errors. Returns how many matched. */
export function applyFieldErrors(form: FormGroup, fields: FieldErrors): number {
  let matched = 0;
  for (const [name, codes] of Object.entries(fields)) {
    const control = form.get(name);
    const code = codes?.[0];
    if (control && code) {
      control.setErrors({ ...control.errors, [code]: true });
      control.markAsTouched();
      matched += 1;
    }
  }
  return matched;
}
