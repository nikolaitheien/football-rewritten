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

### script-src: nonce, not 'unsafe-inline' — and as few scripts as possible

Astro inlines a component's `<script>` directly into the HTML (literal JS
as element content, no `src=`) whenever the bundled result is small and
self-contained. `script-src 'self'` only covers same-origin *requests* — it
says nothing about inline content — so it silently drops any script Astro
inlines this way. This was caught the hard way: the first version of this
CSP shipped with a bare `'self'`, which broke the gallery lightbox, the
YouTube reel's scroll buttons, the FAQ accordion, Nav's scroll-shadow
effect, and the broken-image fallback all at once, since all five lived in
scripts Astro inlines.

The fix wasn't just "add a nonce" — it was first asking whether each script
needed to exist at all. Most didn't:

- **FAQ accordion** → native `<details>/<summary>`. No JS, no CSP surface.
- **Trailer spinner** → `<video poster={...}>` using the CMS's existing
  (previously JSON-LD-only) `posterImage` field. The browser shows the
  poster natively until playback starts; no spinner-removal script needed.
- **Broken-image fallback** → removed outright, not replaced. A `src` that
  404s at request time (stale/bad CMS key) now just shows the browser's
  ordinary broken-image box — acceptable for what's a CMS data-integrity
  edge case, not a normal user-facing state. The "no image uploaded yet"
  placeholder (the dashed-outline box) was always zero-JS — that branch
  renders server-side based on whether `src` is set at all, no runtime
  detection involved — so nothing needed to change there.

Nav's scroll shadow was *also* tried as a CSS scroll-driven animation
(`animation-timeline: scroll(root block)`, `@supports`-guarded) — same
technique `globals.css` uses for `[data-reveal]`, just tracking page scroll
position instead of element visibility. It works, but only in Chromium
(Chrome/Edge/Opera since 2023); Safari has no support at all and Firefox
ships it behind a flag that's off by default. That's not "gracefully
degrades a little," that's "invisible for a large share of real visitors,"
so it was reverted back to the original IntersectionObserver + 1px
sentinel div. If scroll-driven animations ever reach Safari, this is worth
revisiting — check support before bringing it back, not after.

So three scripts remain, each doing something CSS/native HTML genuinely
can't: the gallery lightbox (`<dialog>` open/close/prev/next/keyboard), the
YouTube reel's prev/next scroll buttons, and Nav's scroll shadow. Each
lives as its own `<script is:inline nonce={Astro.locals.cspNonce}>` right
in the component that renders it (`Nav.astro`, `Gallery.astro`,
`YouTubeLatest.astro`) rather than one shared script elsewhere — locality
over minimizing the script count. `src/middleware.ts` generates a random
nonce per request (`crypto.getRandomValues`, base64-encoded) into
`Astro.locals.cspNonce` for all three to use. Two things to know about
that pattern:

- Adding **any** attribute to an Astro `<script>` tag (nonce included)
  makes Astro treat it as `is:inline` — processing (TypeScript stripping,
  bundling, resolving `import`s) is skipped entirely, and the tag's content
  is emitted byte-for-byte. That's why all three scripts are plain,
  dependency-free JS (no generics, no `as` casts, no `import`) rather than
  the TypeScript the original versions used.
- A component whose frontmatter never otherwise touches `Astro` needs an
  explicit `const { cspNonce } = Astro.locals;` line added to its
  frontmatter even if only the *template* writes `Astro.locals.cspNonce` —
  Astro's compiler decides whether to emit the `Astro` binding a component
  needs based on the frontmatter, not the template, so template-only usage
  throws `Astro is not defined` at render time otherwise. `Gallery.astro`/
  `YouTubeLatest.astro` don't need the workaround (both already destructure
  `Astro.props` in frontmatter), but `Nav.astro` does — its frontmatter
  only imports `navLinks` otherwise, so it needs that explicit line or it
  throws at render. This is what'll bite the next component that adds a
  nonce'd script without otherwise touching `Astro` in frontmatter.

The admin bundle (`Layout.astro`'s script, `import "../lib/admin-loader"`)
pulls in Svelte plus the whole `AdminShell` component tree — far too big to
inline — so Astro always emits it as an external `type="module" src="...">`
chunk instead. That one doesn't need a nonce; plain `'self'` already covers
same-origin `src=` scripts regardless of inline-vs-external status.

If a future addition needs a new inline script, default to asking whether
it can be native HTML/CSS first (as above) before reaching for
`nonce`/`is:inline`. Don't delete a `nonce`/`is:inline` pair just to make
an error go away; that silently drops the CSP protection for that script.

### style-src: 'unsafe-inline' is a deliberate exception

`style-src` keeps `'unsafe-inline'` — Svelte and Tailwind both write
dynamic values straight into `style=""` attributes, and small component
`<style>` blocks (Gallery's, the YouTube reel's) get inlined as literal
`<style>` elements the same way small scripts do, which would need the
same nonce treatment under a stricter policy. Locking that down is
possible (the nonce is already computed; it'd just need adding to every
`<style>` tag too) but isn't worth the churn for what's a much
lower-severity gap than inline scripts — style injection alone is a much
narrower attack than script injection.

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
