import { renderNewDeviceEmail } from './new-device.template';

const signedInAt = new Date('2026-12-23T17:20:00Z');

describe('renderNewDeviceEmail', () => {
  it.each([
    ['fr', 'Nouvelle connexion à votre compte', 'le 23 décembre 2026 à 18:20 (heure du Cameroun)'],
    ['en', 'New sign-in to your account', 'on 23 December 2026 at 18:20 (Cameroon time)'],
  ] as const)('renders the %s email in Cameroon time', (locale, subject, when) => {
    const email = renderNewDeviceEmail({ locale, fullName: 'Test Member', signedInAt });
    expect(email.subject).toBe(subject);
    expect(email.text).toContain(when);
    expect(email.html).toContain(`<html lang="${locale}">`);
    expect(email.html).not.toContain('href=');
  });

  it('escapes the name in HTML', () => {
    const email = renderNewDeviceEmail({ locale: 'en', fullName: '<i>X</i>', signedInAt });
    expect(email.html).toContain('Hello &lt;i&gt;X&lt;/i&gt;,');
  });
});
