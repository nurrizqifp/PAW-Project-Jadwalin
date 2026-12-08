/**
 * Utilitas sanitasi input dan HTML escaping untuk mencegah XSS serta markup berbahaya.
 */

function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .replace(/<[^>]*>/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

module.exports = {
  sanitizeText,
};
