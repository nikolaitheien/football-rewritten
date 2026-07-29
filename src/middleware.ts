import { defineMiddleware } from "astro:middleware";
import { isAdminRequest } from "./modules/nikocms/auth";

// Only style-src needs 'unsafe-inline' — Svelte/Tailwind both write dynamic
// values straight into style="" attributes. Everything that used to need
// 'unsafe-inline' for scripts (the MediaSlot onerror="" handler) was moved
// to an addEventListener-based listener instead, so script-src stays strict.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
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

// Cloudflare serves literal files under dist/client (JS/CSS bundles, images,
// robots.txt, the sitemap) straight from the static-asset layer, without
// ever invoking this Worker — see public/_headers for those. This only runs
// for routes the Worker actually renders (/, /404, /admin, /api/*, /media/*),
// which is also the only place a CSP is meaningful: it's enforced against
// the document response, not against each subresource's own headers.
export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.isAdmin = await isAdminRequest(context);

  const response = await next();

  response.headers.set("Content-Security-Policy", CSP);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  if (context.locals.isAdmin && !context.url.pathname.startsWith("/media/")) {
    response.headers.set("Cache-Control", "private, no-store");
  }

  return response;
});
