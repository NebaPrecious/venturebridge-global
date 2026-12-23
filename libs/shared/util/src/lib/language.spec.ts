import { pickInitialLanguage } from './language';

describe('pickInitialLanguage', () => {
  it('returns the stored choice when it is a supported language', () => {
    expect(pickInitialLanguage('en', ['fr-CM'])).toBe('en');
    expect(pickInitialLanguage('fr', ['en-GB'])).toBe('fr');
  });

  it('ignores an unsupported stored value', () => {
    expect(pickInitialLanguage('es', ['en-GB'])).toBe('en');
  });

  it('uses the first French or English browser language', () => {
    expect(pickInitialLanguage(null, ['de-DE', 'en-GB'])).toBe('en');
    expect(pickInitialLanguage(null, ['fr-CM'])).toBe('fr');
    expect(pickInitialLanguage(null, ['EN-us', 'fr'])).toBe('en');
  });

  it('falls back to French', () => {
    expect(pickInitialLanguage(null, ['de'])).toBe('fr');
    expect(pickInitialLanguage(null, [])).toBe('fr');
  });
});
