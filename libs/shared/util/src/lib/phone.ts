/** Cameroonian numbers in E.164 form: +237, then 2 (landline) or 6 (mobile), then 8 digits. */
export const CAMEROON_PHONE_PATTERN = /^\+237[26]\d{8}$/;

/**
 * Normalises a Cameroonian phone number to E.164 (`+237699123456`).
 * Removes whitespace and turns a leading `00` into `+`. Returns null if the result is not a Cameroonian number.
 */
export function normaliseCameroonPhone(input: string): string | null {
  const compact = input.replace(/\s+/g, '');
  const withPlus = compact.startsWith('00') ? `+${compact.slice(2)}` : compact;
  return CAMEROON_PHONE_PATTERN.test(withPlus) ? withPlus : null;
}
