// The two CloudFront functions live inside cloudformation/site.yaml. These tests run the real code from there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const template = readFileSync('cloudformation/site.yaml', 'utf8');
function load(name) {
  const from = template.indexOf('FunctionCode:', template.indexOf(`\n  ${name}:\n`));
  const code = [];
  for (const line of template.slice(template.indexOf('\n', from) + 1).split('\n')) {
    if (line && !line.startsWith('        ')) break;
    code.push(line.slice(8));
  }
  return new Function(`${code.join('\n').replaceAll('${DomainName}', 'inthelab.ie')}; return handler;`)();
}
const addresses = load('Addresses');
const headers = load('Headers');
const visit = (uri, host = 'inthelab.ie') => {
  const r = addresses({ request: { uri, headers: { host: { value: host } } } });
  return r.statusCode ? `${r.statusCode} ${r.headers.location.value}` : r.uri;
};

test('a page address finds its file', () => {
  assert.equal(visit('/'), '/index.html');
  assert.equal(visit('/roadmap'), '/roadmap.html');
  assert.equal(visit('/labs/00-01-what-is-the-cloud'), '/labs/00-01-what-is-the-cloud.html');
});
test('files are left alone', () => {
  for (const f of ['/robots.txt', '/files/app.yaml', '/_astro/a.b.css', '/images/labs/03-01/x.png', '/.well-known/security.txt']) assert.equal(visit(f), f);
});
test('each page has one address', () => {
  for (const u of ['/roadmap/', '/roadmap.html', '/roadmap//']) assert.equal(visit(u), '301 https://inthelab.ie/roadmap');
  assert.equal(visit('/index.html'), '301 https://inthelab.ie/');
  assert.equal(visit('/roadmap', 'www.inthelab.ie'), '301 https://inthelab.ie/roadmap');
});
test('a redirect can only go to this site', () => {
  for (const u of ['//evil.example/', '///evil.example//', '/\\evil.example/', '/%2F%2Fevil.example/']) {
    const to = visit(u);
    if (to.startsWith('301')) assert.equal(new URL(to.slice(4)).host, 'inthelab.ie', u);
  }
});
test('security headers are set', () => {
  const h = headers({ request: { uri: '/roadmap.html' }, response: { headers: {} } }).headers;
  assert.match(h['content-security-policy'].value, /default-src 'self'.*object-src 'none'.*frame-ancestors 'none'/);
  assert.match(h['strict-transport-security'].value, /max-age=31536000/);
  assert.equal(h['x-content-type-options'].value, 'nosniff');
});
