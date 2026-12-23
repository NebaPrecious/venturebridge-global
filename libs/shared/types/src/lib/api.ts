/** Short codes for why a request field was refused. The web app translates them as `errors.field.<code>`. */
export const FIELD_ERROR_CODES = [
  'required',
  'invalid',
  'tooShort',
  'tooLong',
  'common',
  'notAllowed',
] as const;
export type FieldErrorCode = (typeof FIELD_ERROR_CODES)[number];

/** Successful response for a single item. */
export interface ApiData<T> {
  data: T;
}

/** Every error response. Built only by the API's global exception filter. */
export interface ApiErrorBody {
  error: {
    code: string;
    fields?: Partial<Record<string, FieldErrorCode[]>>;
  };
}
