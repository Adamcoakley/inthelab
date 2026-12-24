// Tells security researchers where to report a problem (RFC 9116).
// The build moves it to /.well-known/security.txt, the address they look for: see tools/csp-hashes.mjs
import type { APIRoute } from 'astro';
import { contactEmail } from '../data/site.js';

export const GET: APIRoute = () => {
  // The date has to be less than a year away. Every deploy renews it.
  const expires = new Date(Date.now() + 330 * 24 * 60 * 60 * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
  return new Response(
    `Contact: mailto:${contactEmail}\nExpires: ${expires}\nPreferred-Languages: en\nCanonical: https://inthelab.ie/.well-known/security.txt\n`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
};
