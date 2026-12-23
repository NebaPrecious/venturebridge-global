/**
 * Keeps _tokens.scss identical to the tables in context/ui-context.md, and checks WCAG contrast
 * for the pairs the UI relies on, in light and dark mode.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '../../../..');
const doc = readFileSync(join(root, 'context/ui-context.md'), 'utf8');
const scss = readFileSync(join(__dirname, '_tokens.scss'), 'utf8');

type Values = Map<string, string>;

/** Compares values the way a browser would: ignores case, spaces and trailing decimal zeros (0.50 = 0.5). */
const normalise = (v: string): string =>
  v
    .replace(/\s+/g, '')
    .toLowerCase()
    .replace(/(\.\d*?[1-9])0+\b/g, '$1')
    .replace(/\.0+\b/g, '');

function parseDoc(): { light: Values; dark: Values } {
  const light: Values = new Map();
  const dark: Values = new Map();
  for (const line of doc.split('\n')) {
    const pair = /^\| `(--vb-[a-z0-9-]+)` \| `([^`]+)` \| `([^`]+)` \|/.exec(line);
    if (pair?.[1] && pair[2] && pair[3]) {
      light.set(pair[1], pair[2]);
      dark.set(pair[1], pair[3]);
      continue;
    }
    const single = /^\| `(--vb-[a-z0-9-]+)` \| (\d+(?:px|ms)) \|/.exec(line);
    if (single?.[1] && single[2]) {
      light.set(single[1], single[2]);
    }
  }
  return { light, dark };
}

/** Returns the declarations inside the first `{ … }` block that follows `selector`. */
function block(selector: string): Values {
  const start = scss.indexOf(selector);
  if (start < 0) {
    throw new Error(`Block not found: ${selector}`);
  }
  const open = scss.indexOf('{', start);
  const close = scss.indexOf('}', open);
  const body = scss.slice(open + 1, close);
  const values: Values = new Map();
  for (const match of body.matchAll(/(--vb-[a-z0-9-]+):\s*([^;]+);/g)) {
    if (match[1] && match[2]) {
      values.set(match[1], match[2].trim());
    }
  }
  return values;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const docValues = parseDoc();
const light = block(':root {');
const dark = block('@mixin vb-dark-tokens {');
const modes = { light, dark } as const;

describe('design tokens', () => {
  it('reads a full token set from ui-context.md', () => {
    expect(docValues.light.size).toBeGreaterThanOrEqual(55);
    expect(docValues.dark.size).toBeGreaterThanOrEqual(40);
  });

  it.each(['light', 'dark'] as const)('matches every %s value in ui-context.md', (mode) => {
    const expected = docValues[mode];
    const actual = modes[mode];
    const mismatches = [...expected]
      .filter(([token, value]) => normalise(actual.get(token) ?? 'MISSING') !== normalise(value))
      .map(([token, value]) => `${token}: expected ${value}, got ${actual.get(token) ?? 'MISSING'}`);
    expect(mismatches).toEqual([]);
  });

  it('applies the dark values both by class and by the system setting', () => {
    expect(scss).toMatch(/:root\.vb-dark\s*\{\s*@include vb-dark-tokens;\s*\}/);
    expect(scss).toMatch(
      /@media \(prefers-color-scheme: dark\)\s*\{\s*:root:not\(\.vb-light\)\s*\{\s*@include vb-dark-tokens;\s*\}\s*\}/,
    );
  });

  it.each(['light', 'dark'] as const)('keeps every -rgb triplet in step with its hex value (%s)', (mode) => {
    const values = modes[mode];
    const rgbTokens = [...values.keys()].filter((t) => t.endsWith('-rgb'));
    expect(rgbTokens.length).toBeGreaterThanOrEqual(10);
    for (const token of rgbTokens) {
      const hex = values.get(token.replace(/-rgb$/, '')) ?? '';
      expect({ token, rgb: normalise(values.get(token) ?? '') }).toEqual({
        token,
        rgb: hexToRgb(hex).join(','),
      });
    }
  });

  const pairs: readonly [fg: string, bg: string, min: number][] = [
    ['text-primary', 'background', 4.5],
    ['text-primary', 'surface', 4.5],
    ['text-secondary', 'surface', 4.5],
    ['text-muted', 'surface-secondary', 4.5],
    ['text-muted', 'background', 4.5],
    ['steel-foreground', 'steel', 4.5],
    ['on-solid', 'warning', 4.5],
    ['gold-foreground', 'gold-light', 4.5],
    ['border-strong', 'surface', 3],
    // Welcome screen
    ['inverse', 'inverse-foreground', 4.5],
    ['inverse-foreground', 'inverse', 4.5],
    ['inverse-muted', 'inverse', 4.5],
    ['gold', 'inverse', 3],
  ];

  for (const mode of ['light', 'dark'] as const) {
    it.each(pairs)(`${mode}: %s on %s is at least %d:1`, (fg, bg, min) => {
      const values = modes[mode];
      const ratio = contrast(values.get(`--vb-${fg}`) ?? '', values.get(`--vb-${bg}`) ?? '');
      expect(ratio).toBeGreaterThanOrEqual(min);
    });
  }
});
