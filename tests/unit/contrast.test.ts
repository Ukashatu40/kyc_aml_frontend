import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8');

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Raw `--name: value` declarations (hex or var(--other)) from one block of the file. */
function declarations(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6}|var\(--[a-z-]+\))\s*;/gi)) {
    out[m[1] as string] = m[2] as string;
  }
  return out;
}

const rootBlock = css.slice(0, css.indexOf('@media (prefers-color-scheme: dark)'));
const darkBlock = css.slice(css.indexOf(":root[data-theme='dark']"));

/** Resolve a token like CSS does: follow var() aliases until a hex value. */
function resolver(raw: Record<string, string>) {
  const resolve = (name: string): string => {
    const value = raw[name];
    if (!value) throw new Error(`token --${name} is not defined`);
    const alias = /^var\(--([a-z-]+)\)$/.exec(value);
    return alias ? resolve(alias[1] as string) : value;
  };
  return resolve;
}

const themes = {
  light: resolver(declarations(rootBlock)),
  dark: resolver({ ...declarations(rootBlock), ...declarations(darkBlock) }),
};

// Text-bearing colours must reach 4.5:1 on both surfaces; the focus ring (non-text UI) 3:1.
const TEXT_TOKENS = ['ink', 'ink-muted', 'primary', 'verified', 'attention', 'danger'];

describe.each(Object.entries(themes))('%s theme contrast', (_name, token) => {
  for (const fg of TEXT_TOKENS) {
    for (const bg of ['canvas', 'surface']) {
      it(`${fg} on ${bg} is at least 4.5:1`, () => {
        expect(ratio(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
  it('on-primary text on primary is at least 4.5:1', () => {
    expect(ratio(token('on-primary'), token('primary'))).toBeGreaterThanOrEqual(4.5);
  });
  it('the focus ring is at least 3:1 against canvas and surface', () => {
    expect(ratio(token('focus'), token('canvas'))).toBeGreaterThanOrEqual(3);
    expect(ratio(token('focus'), token('surface'))).toBeGreaterThanOrEqual(3);
  });
});
