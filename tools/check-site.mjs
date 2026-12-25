// Checks the built site in dist/. Run by GitHub on every pull request and before every deploy:
//   npm run build && npm run check
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = 'dist';
const problems = [];
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const files = walk(root);
const pages = files.filter((f) => f.endsWith('.html'));
const isFile = (p) => existsSync(p) && statSync(p).isFile();
const found = (url) => {
  const p = join(root, decodeURI(url));
  return url === '/' || isFile(p) || isFile(`${p}.html`);
};

let links = 0;
for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  const say = (msg) => problems.push(`${page}: ${msg}`);
  for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    links++;
    if (!found(url)) say(`broken link ${url}`);
    if (url !== '/' && url.endsWith('/')) say(`link ends in a slash, which causes a redirect: ${url}`);
  }
  if (!/<title>[^<]+<\/title>/.test(html)) say('no title');
  if (html.includes('{{')) say('a {{placeholder}} was not filled in');
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1] ?? '';
  if (!canonical || canonical.endsWith('.html')) say(`bad canonical address "${canonical}"`);
  // The security policy blocks code in attributes, so a button that relies on it would do nothing
  for (const [, h] of html.replace(/<(script|pre|code)\b[\s\S]*?<\/\1>/g, '').matchAll(/<[a-z][^>]*\s(on[a-z]+)="/g)) say(`inline handler ${h}, use addEventListener`);
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(tag)) say(`image without alt text: ${tag.slice(0, 80)}`);
}

// The Content-Security-Policy blocks fonts inside data: addresses
for (const css of files.filter((f) => f.endsWith('.css'))) {
  if (/url\(["']?data:(font|application\/(x-)?font)/.test(readFileSync(css, 'utf8'))) problems.push(`${css}: a font is inlined as a data: address`);
}

if (pages.length < 50) problems.push(`only ${pages.length} pages were built`);
if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`${pages.length} pages and ${links} links checked. No problems.`);
