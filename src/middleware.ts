import { defineMiddleware } from "astro:middleware";
import { isAdminRequest } from "./modules/nikocms/auth";

function generateNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

// Astro inlines a component's <script> directly into the HTML (no `src=`,
// just the compiled JS as element content) whenever the bundled script is
// small and self-contained — true for every hoisted script in this project
// except the admin bundle (Nav, Trailer, Gallery, YouTubeLatest, FAQ,
// media-fallback all qualify). A bare `script-src 'self'` only covers
// same-origin *requests*, so it silently drops every one of those inline
// scripts — 'self' says nothing about inline content. Rather than
// 'unsafe-inline' (which would also let an injected script run), each of
// those <script> tags carries `nonce={Astro.locals.cspNonce}`, generated
// fresh per request here, before `next()` so it's available when Astro
// renders the page.
function buildCsp(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://i.ytimg.com",
    "font-src 'self' data:",
    "media-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

// Cloudflare serves literal files under dist/client (JS/CSS bundles, images,
// robots.txt, the sitemap) straight from the static-asset layer, without
// ever invoking this Worker — see public/_headers for those. This only runs
// for routes the Worker actually renders (/, /404, /admin, /api/*, /media/*),
// which is also the only place a CSP is meaningful: it's enforced against
// the document response, not against each subresource's own headers.
export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.isAdmin = await isAdminRequest(context);
  context.locals.cspNonce = generateNonce();

  const response = await next();

  response.headers.set(
    "Content-Security-Policy",
    buildCsp(context.locals.cspNonce),
  );
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );

  if (context.locals.isAdmin && !context.url.pathname.startsWith("/media/")) {
    response.headers.set("Cache-Control", "private, no-store");
  } else if (!context.locals.isAdmin && context.url.pathname === "/") {
    // Content only changes on publish, so a short shared cache absorbs most
    // of the D1 read anonymous visitors would otherwise trigger on every
    // request. Short enough that a stale response after publishing isn't
    // noticeable, with SWR so a cache miss never blocks on a fresh D1 read.
    response.headers.set(
      "Cache-Control",
      "public, max-age=60, stale-while-revalidate=300",
    );
  }

  return response;
});
