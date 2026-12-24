import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { applyTokens } from '../src/lib/personalize.js';

const dir = 'src/content/labs/';
const labs = readdirSync(dir).map((f) => [f, readFileSync(dir + f, 'utf8')]);

test("a learner's name can't run as code", () => {
  const out = applyTokens('Hi {{name}}, make {{ns}}-vpc', '<img src=x onerror=alert(1)>');
  assert.doesNotMatch(out, /<img/);
  assert.match(applyTokens('{{ns}}-vpc', 'Adam'), /^adam-vpc$/);
});
test('lab numbers mentioned in the text exist', () => {
  const real = new Set(labs.map(([f]) => f.split('-').slice(0, 2).map(Number).join('.')));
  for (const [f, text] of labs) for (const [, n] of text.matchAll(/Labs? (\d+\.\d+)/g)) assert.ok(real.has(n), `${f} mentions Lab ${n}`);
});
test('nothing private is published', () => {
  const secret = /AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|gh[ps]_[A-Za-z0-9]{30,}/;
  for (const [f, text] of labs) assert.doesNotMatch(text.replaceAll('AKIAIOSFODNN7EXAMPLE', ''), secret, f);
});

test('dark mode rules inside a page or layout can reach the theme on <html>', () => {
  // Astro limits these styles to the file they're in, so a bare [data-theme] silently never matches.
  for (const dir of ['src/pages', 'src/layouts', 'src/components']) {
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.astro'))) {
      const css = [...readFileSync(`${dir}/${file}`, 'utf8').matchAll(/<style(?![^>]*is:global)[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
      assert.doesNotMatch(css, /^\s*\[data-theme/m, `${dir}/${file}: write :global([data-theme="dark"])`);
    }
  }
});
