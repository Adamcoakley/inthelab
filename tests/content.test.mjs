import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { withNames } from '../src/lib/names.js';
import { warmups } from '../src/data/warmups.js';

const dir = 'src/content/labs/';
const labs = readdirSync(dir).map((f) => [f, readFileSync(dir + f, 'utf8')]);

const field = (text, name) => (text.match(new RegExp(`^${name}: (.*)$`, 'm')) || [])[1];

test('every name starts with the course prefix, in text and in descriptions', () => {
  assert.equal(withNames('<p>{{ns}}-vpc</p>'), '<p>inthelab-vpc</p>');
  assert.equal(withNames('<img alt="{{ns}}-vpc">'), '<img alt="inthelab-vpc">');
});
test("no lab, picture description or download uses somebody's own name for a resource", () => {
  const files = [...labs, ...readdirSync('public/files').map((f) => [f, readFileSync(`public/files/${f}`, 'utf8')])];
  for (const [f, text] of files) assert.doesNotMatch(text, /\badam[-/]/i, `${f} should say {{ns}}-`);
});
test('the checksum in the labs matches the file people download', () => {
  const sum = createHash('sha256').update(readFileSync('public/files/hello-server.py')).digest('hex');
  const places = ['public/files/user-data.sh', dir + '03-04-put-a-website-on-it.md', dir + '03-08-rebuild-it-automatically.md'];
  for (const file of places) assert.ok(readFileSync(file, 'utf8').includes(`${sum}  /opt/hello/hello-server.py`), `${file} has an old checksum. The file is now ${sum}`);
});
test('the checksum in Lab 7.6 matches the shop people download', () => {
  const sum = createHash('sha256').update(readFileSync('public/files/shop-server.py')).digest('hex');
  assert.ok(readFileSync(dir + '07-06-an-app-that-remembers.md', 'utf8').includes(`${sum}  shop-server.py`), `Lab 7.6 has an old checksum. The file is now ${sum}`);
});
test('type, time and cost fit on one line on a phone', () => {
  const types = { lab: 'Hands-on lab', concept: 'Concept', challenge: 'Challenge' };
  for (const [f, text] of labs) {
    const line = `${types[field(text, 'type')]} · ${field(text, 'time')} · ${field(text, 'cost')}`;
    assert.ok(line.length <= 40, `${f}: "${line}" is too long. Put the detail in costNote`);
  }
});
test('a lab that costs money by the hour says what to switch off', () => {
  for (const [f, text] of labs) if (field(text, 'cost').includes('/hour')) assert.match(text, /^## (Step \d+: )?(Keep or delete|Clean up|Delete)/m, f);
});
test('warm-up questions come from earlier phases', () => {
  for (const [phase, picks] of Object.entries(warmups)) for (const [label] of picks) assert.ok(Number(label.split('.')[0]) < Number(phase), `Phase ${phase} asks about Lab ${label}`);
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
