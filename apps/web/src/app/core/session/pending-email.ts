const KEY = 'vb.pendingEmail';

/**
 * The address just used to sign up, so Check your inbox can show it and resend to it.
 * sessionStorage only (gone when the tab closes), removed on sign-in, never put in a URL.
 * Storage can be blocked (private mode), so every call is guarded.
 */
export function readPendingEmail(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function writePendingEmail(email: string): void {
  try {
    sessionStorage.setItem(KEY, email);
  } catch {
    // Not stored: Check your inbox then asks for the address.
  }
}

export function clearPendingEmail(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing stored, nothing to clear.
  }
}
