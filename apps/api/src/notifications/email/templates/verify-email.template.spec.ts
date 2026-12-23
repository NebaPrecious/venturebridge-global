import { renderVerifyEmail } from './verify-email.template';

const link = 'http://localhost:4200/verify-email?token=abcDEF123_-abcDEF123_-abcDEF123_-abcDEF123_';

describe('renderVerifyEmail', () => {
  it.each([
    ['fr', 'Confirmez votre adresse e-mail', 'Bonjour'],
    ['en', 'Confirm your email address', 'Hello'],
  ] as const)('renders the %s email', (locale, subject, greeting) => {
    const email = renderVerifyEmail({ locale, fullName: 'Test Member', link, validHours: 24 });

    expect(email.subject).toBe(subject);
    expect(email.html).toContain(`<html lang="${locale}">`);
    expect(email.html.split(`href="${link}"`)).toHaveLength(2);
    expect(email.html.split(`>${link}</p>`)).toHaveLength(2);
    expect(email.html).toContain(`${greeting} Test Member,`);
    expect(email.text).toContain(link);
    expect(email.text).toContain('24');
    // No colon after the button label: French would need a no-break space before it.
    expect(email.text).not.toMatch(/:\n/);
  });

  it('escapes the name in HTML and keeps it as typed in text', () => {
    const email = renderVerifyEmail({ locale: 'en', fullName: '<b>Test</b> & Co', link, validHours: 24 });
    expect(email.html).toContain('Hello &lt;b&gt;Test&lt;/b&gt; &amp; Co,');
    expect(email.html).not.toContain('<b>Test</b>');
    expect(email.text).toContain('Hello <b>Test</b> & Co,');
  });
});
