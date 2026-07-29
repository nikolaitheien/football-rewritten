# SEO, sharing, and security headers

## Structured data

Structured data (schema.org JSON-LD) is emitted as a single `@graph` — one
`<script type="application/ld+json">` in `Layout.astro`'s `<head>`, not one
script per component. Node builders live in `src/lib/json-ld.ts`
(`buildOrganizationNode`, `buildWebSiteNode`, `buildPersonNode`,
`buildVideoGameNode`, `buildVideoObjectNode`, `buildImageObjectNode`,
`buildFaqPageNode`); `index.astro` assembles the array from already-fetched
page data and passes it to `Layout` via the `jsonLd` prop.

`SITE_URL` is read from `astro.config.mjs`'s `site` field via the
`astro:config/server` virtual module (with a hardcoded fallback to the real
workers.dev URL, only relevant if `site` were ever left unset) — so the
domain never needs to be updated in two places if it changes. `robots.txt`,
`llms.txt`, and `Layout.astro`'s canonical/OG URLs all import the same
`SITE_URL` constant rather than re-deriving it.

`FAQPage` and `VideoObject` (trailer) are conditionally included, matching
the sections they describe (only when `faq` has items / `trailer.videoUrl`
is set); `VideoGame.screenshot` similarly only picks up gallery items once
they have real images uploaded (`ImageObject` per screenshot). `Person`
(`buildPersonNode`) is Geografifa, the creator — hardcoded (name/url/
sameAs, verified via web search against his YouTube/Patreon), not sourced
from CMS content, since it's fixed site identity rather than editable copy;
`Organization.founder` and `VideoGame.creator` both reference it by `@id`.

## Sitemap

`@astrojs/sitemap` is wired up in `astro.config.mjs` with no extra config.
It can't enumerate SSR routes that take dynamic params (`/media/[...key]`,
for instance — there's no way to know what values those would take without
prerendering them), but `/` has none, so it's picked up from the route
manifest the same way a prerendered page would be. `/admin`, `/api/*`, and
the `robots.txt`/`llms.txt` endpoints don't show up either, since the
integration only considers `page` routes (`.astro` components), not
`endpoint` routes (`.ts` files exporting `GET`/`POST`/etc.) — so nothing
needs excluding by hand. If a real second page ever gets added, confirm it
shows up in `dist/client/sitemap-0.xml` after a build rather than assuming.

Output lands at `/sitemap-index.xml` (→ `/sitemap-0.xml`) in `dist/client`,
served as a static file.

## robots.txt and llms.txt

Both are Astro endpoints (`src/pages/robots.txt.ts`, `src/pages/llms.txt.ts`)
rather than static files in `public/`, specifically so they can import
`SITE_URL` instead of hardcoding the domain a third time. Both set
`export const prerender = true` since neither depends on per-request state,
so they're built once and served as static files, same as any other asset.

`robots.txt` disallows `/admin` and `/api/` and points at the sitemap.
`llms.txt` follows the [llmstxt.org](https://llmstxt.org) convention; it
deliberately doesn't restate CMS-editable marketing copy (which can change
without a redeploy) and instead points back at the homepage as the source
of truth for anything that isn't fixed site identity.

## Open Graph / Twitter cards

`Layout.astro` takes `image`, `type`, and `noindex` props alongside the
existing `title`/`description`, and renders `og:*` and `twitter:*` meta tags
plus a `<link rel="canonical">` from them (canonical URL is computed from
`Astro.url.pathname` + `SITE_URL`, not passed in per page).

`index.astro` passes the CMS hero image (`hero.heroImage`, resolved to an
absolute URL via `absoluteMediaUrl` from `json-ld.ts`) as `image` — the
og:image is whatever screenshot is actually live on the page, not a
separately-maintained static asset, so it can't drift from what visitors
see. Pages with no natural image (or that don't set one) fall back to
`android-chrome-512x512.png`. `404.astro` sets `noindex`.

## Security headers / CSP

Cloudflare serves anything that's a literal file under `dist/client`
(hashed JS/CSS, icons, `robots.txt`, `sitemap-index.xml`) directly from the
static-assets layer, without ever invoking the Worker — so headers set in
`src/middleware.ts` don't reach those responses. `public/_headers` covers
that gap (baseline `X-Content-Type-Options`/`Referrer-Policy`, plus
long-lived immutable caching for content-hashed `/_astro/*` files).

Everything the Worker actually renders (`/`, `/404`, `/admin`, `/api/*`,
`/media/*`) gets its headers from `src/middleware.ts` instead, which is also
the only place a CSP is meaningful — it's enforced against the document
response, not against each static subresource individually.

### script-src: nonce, not 'unsafe-inline'

Astro inlines a component's `<script>` directly into the HTML (literal JS
as element content, no `src=`) whenever the bundled result is small and
self-contained — true for every hoisted script in this project except the
admin bundle: `Nav`, `Trailer`, `Gallery`, `YouTubeLatest`, `FAQ`, and
`Layout`'s own broken-image-fallback script all get inlined this way.
`script-src 'self'` only covers same-origin *requests* — it says nothing
about inline content — so it silently drops every one of those scripts.
This was caught the hard way: the first version of this CSP shipped with a
bare `'self'`, which broke the gallery lightbox, the YouTube reel's
scroll buttons, the FAQ accordion, and Nav's scroll-shadow effect, all at
once, since all of them live in scripts Astro inlines.

Rather than `'unsafe-inline'` (which would just as happily execute an
*injected* inline script), `src/middleware.ts` generates a random nonce per
request (`crypto.getRandomValues`, base64-encoded) into
`Astro.locals.cspNonce`, and every one of those six `<script>` tags carries
`nonce={Astro.locals.cspNonce}`. Two things fall out of that:

- Adding **any** attribute to an Astro `<script>` tag (nonce included)
  makes Astro treat it as `is:inline` — processing (TypeScript stripping,
  bundling, resolving `import`s) is skipped entirely, and the tag's content
  is emitted byte-for-byte. All six scripts had to be rewritten as plain,
  dependency-free JS (no generics, no `as` casts, no `interface` blocks, no
  `import`) to still work once that kicked in. The broken-image-fallback
  listener specifically used to live in its own `src/lib/media-fallback.ts`
  imported from `Layout.astro`; it's now inlined directly in `Layout.astro`
  for the same reason — a wrapper `<script>import "./media-fallback"` tag
  can't take a nonce without also losing the ability to resolve that
  import.
- A component whose frontmatter never otherwise touches `Astro` (only
  `Nav.astro`, here) needs an explicit `const { cspNonce } = Astro.locals;`
  line added to its frontmatter even though the template already writes
  `Astro.locals.cspNonce` — Astro's compiler decides whether to emit the
  `Astro` binding a component needs based on whether the *frontmatter*
  references it, not the template, so template-only usage throws `Astro is
  not defined` at render time otherwise.

The admin bundle (`Layout.astro`'s other script, `import "../lib/admin-loader"`)
pulls in Svelte plus the whole `AdminShell` component tree — far too big to
inline — so Astro always emits it as an external `type="module" src="...">`
chunk instead. That one doesn't need a nonce; plain `'self'` already covers
same-origin `src=` scripts regardless of inline-vs-external status.

If a future edit to any of these six scripts needs an `import` or real
TypeScript again, either move that logic into the admin bundle (already
processed normally) or reconsider whether it still belongs in a nonce'd
`is:inline` script at all — don't just delete the `nonce`/`is:inline`
pair to make an error go away, that silently drops the CSP protection for
that script.

### style-src: 'unsafe-inline' is a deliberate exception

`style-src` keeps `'unsafe-inline'` — Svelte and Tailwind both write
dynamic values straight into `style=""` attributes, and unlike script-src,
Astro doesn't inline component `<style>` blocks as literal `<style>`
elements needing a matching nonce (they're extracted to an external
stylesheet). Locking down `style-src` too isn't worth the churn for what's
a much lower-severity gap than inline scripts.

`img-src` allows `https://i.ytimg.com` for YouTube thumbnail images
(`YouTubeLatest.astro`); everything else media-related is same-origin,
served through `/media/[...key]`.

## Scope

This is now the actual SEO/sharing/security surface for the site — sitemap,
robots.txt, llms.txt, OG/Twitter cards, canonical URLs, and a CSP are all in
place. The earlier "don't add more without asking" note here is gone;
extending any of the above (more schema types, per-page OG images for
future pages, etc.) doesn't need a check-in first. What's still worth a
conversation before changing: loosening the CSP (particularly re-adding
`'unsafe-inline'` for scripts), or swapping `SITE_URL`'s hardcoded
workers.dev fallback for a real custom domain (tracked as a TODO in
`astro.config.mjs`, not done here).
