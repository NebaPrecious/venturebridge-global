import { emailText, escapeHtml } from './email-copy';

describe('emailText', () => {
  it('reads the copy in each language and fills in parameters', () => {
    expect(emailText('en', 'email.verifyEmail.greeting', { name: 'Test Member' })).toBe('Hello Test Member,');
    expect(emailText('fr', 'email.verifyEmail.expiry', { hours: 24 })).toBe(
      'Ce lien est valable 24 heures et ne fonctionne qu’une seule fois.',
    );
  });

  it('throws on a missing key or parameter', () => {
    expect(() => emailText('en', 'email.nothing.here')).toThrow('missing en key email.nothing.here');
    expect(() => emailText('fr', 'email.verifyEmail.greeting')).toThrow('missing param name');
  });
});

describe('escapeHtml', () => {
  it('escapes the five HTML special characters', () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;',
    );
  });
});
