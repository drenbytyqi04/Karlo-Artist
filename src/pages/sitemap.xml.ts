import type { APIRoute } from 'astro';
import { getExhibitions, getProjects, getTexts, getWorks } from '../lib/content';

// List of every page for search engines (linked from robots.txt)
export const GET: APIRoute = async ({ site }) => {
  const works = (await getWorks()).filter((w) => !w.data.partOf);
  const projects = await getProjects();
  const exhibitions = (await getExhibitions()).filter((ex) => projects.some((p) => p.id === ex.data.project));
  const texts = await getTexts();
  const paths = [
    '/',
    '/about/',
    '/works/',
    ...works.map((w) => `/works/${w.id}/`),
    '/projects/',
    ...projects.map((p) => `/projects/${p.id}/`),
    ...exhibitions.map((ex) => `/projects/${ex.data.project}/${ex.id.split('/').pop()}/`),
    '/text/',
    ...texts.map((t) => `/text/${t.id}/`),
    '/contact/',
  ];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site)}</loc></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
