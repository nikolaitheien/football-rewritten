import type { APIRoute } from "astro";
import { SITE_URL } from "../lib/json-ld";

// Prerendered for the same reason as robots.txt: nothing here is per-request.
export const prerender = true;

const body = `# Football Rewritten

> A football management game rebuilt from the ground up, in development by Geografifa.

This site is the game's marketing and wishlist page: hero pitch, trailer,
screenshots, feature list, pricing tiers, FAQ, and latest devlogs. Wishlist
and social links (Steam, Discord, Patreon, YouTube) are managed through the
site's CMS and shown on the homepage itself — treat the homepage as the
source of truth for those over this file.

## Pages

- [Homepage](${SITE_URL}/): everything — trailer, gallery, features, pricing, FAQ, latest videos.

## Creator

- Geografifa — https://www.youtube.com/@Geografifa
`;

export const GET: APIRoute = () =>
  new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
