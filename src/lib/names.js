/* ============================================================
   Names for the things learners create in AWS.
   Lab text says {{ns}}-vpc. When the site is built, {{ns}} becomes "inthelab",
   so everyone gets inthelab-vpc, on any device, and can find everything
   the course made by searching for "inthelab-".

   The site used to ask for a name and use that instead. Anyone who gave one has
   already built adam-vpc, so if a name is still saved in their browser, keep using it.
   ============================================================ */

export const PREFIX = 'inthelab';
const OLD_KEY = 'bp_learner_name';

/** Turn a saved name into a safe resource prefix: "José Díaz" -> "jose-diaz".
 *  AWS-name-safe: lowercase letters, numbers and hyphens. */
export function toSlug(raw) {
  const slug = (raw || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // strip accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20);
  return slug || PREFIX;
}

/** At build time: fill in every {{ns}}. In text it's wrapped, so keepOldName can find it.
 *  Inside a tag (an image's alt text, say) there's nothing to wrap, so it's plain. */
export function withNames(html) {
  return html
    .split(/(<[^>]*>)/)
    .map((part, i) => part.replaceAll('{{ns}}', i % 2 ? PREFIX : `<span data-ns>${PREFIX}</span>`))
    .join('');
}

/** In the browser: swap in the name an earlier visitor saved, if there is one. */
export function keepOldName(root = document) {
  let raw = '';
  try { raw = localStorage.getItem(OLD_KEY) || ''; } catch {}
  if (!raw) return;
  const slug = toSlug(raw);
  // textContent, never innerHTML: a saved name is text, whatever is in it
  root.querySelectorAll('[data-ns]').forEach((el) => { el.textContent = slug; });
}
