import en from './en.json';
import fr from './fr.json';
import { loadTranslation, type TranslationTree } from './load-translation';

function leaves(tree: TranslationTree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      out.set(path, value);
    } else {
      for (const [p, v] of leaves(value, path)) {
        out.set(p, v);
      }
    }
  }
  return out;
}

describe('translations', () => {
  const enKeys = leaves(en);
  const frKeys = leaves(fr);

  it('has exactly the same keys in French and English', () => {
    expect([...frKeys.keys()].sort()).toEqual([...enKeys.keys()].sort());
  });

  it('has no empty values', () => {
    for (const [key, value] of [...enKeys, ...frKeys]) {
      expect({ key, empty: value.trim() === '' }).toEqual({ key, empty: false });
    }
  });

  it('loads each language file', async () => {
    expect(leaves(await loadTranslation('fr')).get('welcome.createAccount')).toBe('Créer un compte');
    expect(leaves(await loadTranslation('en')).get('welcome.createAccount')).toBe('Create an account');
  });
});
