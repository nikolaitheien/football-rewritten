import type { APIRoute } from "astro";
import { SITE_URL } from "../lib/json-ld";

// Prerendered: identical for every request, so it's built once as a static
// asset rather than re-computed by the Worker on every crawl hit.
export const prerender = true;

const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap-index.xml
`;

export const GET: APIRoute = () =>
  new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
