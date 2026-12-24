// Lists the exact inline scripts each page is allowed to run, as a Content-Security-Policy in the page.
// If anything ever managed to add a script to a page, the browser would refuse to run it.
// The header from CloudFront (cloudformation/site.yaml) covers everything else. Browsers apply both.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const inlineScripts = (html) =>
  [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(([, attrs, body]) => body && !/\bsrc=/.test(attrs) && !/type="application\//.test(attrs))
    .map(([, , body]) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`);

export default function cspHashes() {
  return {
    name: 'csp-hashes',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const root = fileURLToPath(dir);
        for (const f of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html'))) {
          const file = join(root, f);
          const html = readFileSync(file, 'utf8');
          const allowed = [...new Set(inlineScripts(html))].join(' ');
          const meta = `<meta http-equiv="content-security-policy" content="script-src 'self' ${allowed}">`;
          writeFileSync(file, html.replace(/(<meta charset="[^"]*"\s*\/?>)/i, `$1${meta}`));
        }
        // Astro skips folders that start with a dot, so security.txt is moved into place here
        if (existsSync(join(root, 'security.txt'))) {
          mkdirSync(join(root, '.well-known'), { recursive: true });
          renameSync(join(root, 'security.txt'), join(root, '.well-known/security.txt'));
        }
      },
    },
  };
}
