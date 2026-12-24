import { defineConfig } from 'astro/config';
import cspHashes from './tools/csp-hashes.mjs';

// A static site: plain HTML, CSS and JS go into ./dist, which is uploaded to S3
// and served by CloudFront. No server, no database.
export default defineConfig({
  output: 'static',
  // The public address. Used for canonical links, Open Graph tags and the sitemap.
  site: 'https://inthelab.ie',
  integrations: [cspHashes()],
  // Build /labs/x as labs/x.html, so the host serves the address without a redirect to /labs/x/.
  build: { format: 'file' },
  trailingSlash: 'never',
  // Never turn small fonts into data: addresses. The Content-Security-Policy in cloudformation/site.yaml blocks them.
  vite: { build: { assetsInlineLimit: 0 } },
});
