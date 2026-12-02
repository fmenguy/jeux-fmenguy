// Sitemap du site de jeux, généré au build et déclaré dans public/robots.txt.
// Les pages Astro sont trouvées seules. Les jeux en HTML statique de public/
// sont à déclarer dans STATIQUES : le dossier contient aussi des maquettes et
// des fichiers internes qui n'ont rien à faire dans un moteur de recherche.
import type { APIRoute } from 'astro';

const SITE = 'https://jeux.fmenguy.fr';

const STATIQUES = ['/fda/', '/orbique/', '/eryndor/', '/ecosim/ecosystem'];

export const GET: APIRoute = () => {
  const pages = Object.keys(import.meta.glob('./**/*.astro'))
    .map((f) => f.replace(/^\.\//, '/').replace(/\.astro$/, '').replace(/(^|\/)index$/, '$1'))
    .filter((p) => p !== '/404' && !p.includes('[') && !p.startsWith('/strates/recette'))
    .map((p) => (p.endsWith('/') ? p : `${p}/`));

  const urls = [...new Set([...pages, ...STATIQUES])].sort();
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n') +
    '\n</urlset>\n';

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
