// A plain sitemap, built with the site. No plugin needed: it lists the fixed pages plus every published lab.
import type { APIRoute } from 'astro';
import { getOrderedLabs } from '../lib/labs.js';

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://inthelab.ie');
  const labs = await getOrderedLabs();
  const paths = ['/', '/roadmap', '/networking-check', '/reference', '/privacy', '/terms', ...labs.map((lab) => `/labs/${lab.id}`)];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, base).href}</loc></url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
