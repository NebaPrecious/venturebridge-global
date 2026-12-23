import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { EMAIL_COLOURS } from './email-layout';

/** The light-mode block of the token file: the first `:root { … }`. */
function lightTokens(): Map<string, string> {
  const scss = readFileSync(join(__dirname, '../../../../../libs/ui/src/styles/_tokens.scss'), 'utf8');
  const start = scss.indexOf(':root {');
  const block = scss.slice(start, scss.indexOf('\n}', start));
  const tokens = new Map<string, string>();
  for (const match of block.matchAll(/--vb-([a-z-]+):\s*([^;]+);/g)) {
    const [, name, value] = match;
    if (name !== undefined && value !== undefined) tokens.set(name, value.trim().toLowerCase());
  }
  return tokens;
}

describe('EMAIL_COLOURS', () => {
  it('matches the light-mode design tokens', () => {
    const tokens = lightTokens();
    for (const [name, value] of Object.entries(EMAIL_COLOURS)) {
      expect({ name, value: tokens.get(name) }).toEqual({ name, value });
    }
  });
});
