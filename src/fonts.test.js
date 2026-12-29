// ADDED (fonts): Poppins on headings, Inter everywhere else
import { readFileSync } from 'node:fs';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import { beforeAll, describe, expect, it } from 'vitest';
import config from '../tailwind.config.js';

const fontOf = (root, matches) => {
  let font;
  root.walkRules((rule) => {
    if (matches(rule.selector)) rule.walkDecls('font-family', (d) => { font = d.value; });
  });
  return font;
};

describe('app fonts', () => {
  let root;
  beforeAll(async () => {
    const css = readFileSync('src/index.css', 'utf8');
    root = (await postcss([tailwindcss(config)]).process(css, { from: 'src/index.css' })).root;
  });

  it('uses Inter as the default font', () => {
    expect(fontOf(root, (s) => /(^|,)\s*html\b/.test(s))).toMatch(/^Inter,/);
  });

  it('uses Poppins for every heading level', () => {
    expect(fontOf(root, (s) => /^h1,\s*h2,\s*h3,\s*h4,\s*h5,\s*h6$/.test(s))).toMatch(/^Poppins,/);
  });

  it('leaves headings inside email previews in the email font', () => {
    expect(fontOf(root, (s) => s.includes('.email-preview-content'))).toBe('inherit');
  });

  it('loads both fonts', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('family=Inter:');
    expect(html).toContain('family=Poppins:');
  });
});
