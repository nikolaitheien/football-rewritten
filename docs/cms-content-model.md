# Content model & schema

TinaCMS was fully removed in favor of a custom-built, Cloudflare-native CMS
called **nikocms** (`src/modules/nikocms/`, documented in
[cms-editor.md](./cms-editor.md)). Reasoning: SSG isn't inherently better
for SEO than cached SSR, and this project doesn't actually need git-based
content editing — a lightweight D1/R2-backed admin fits the Cloudflare-first
stack better. nikocms is deliberately generic (it never references this
project's collection names) because the same engine is meant to be reused,
with modification, across other Cloudflare-stack projects — the sibling
`sandra-portfolio` project has an independent, similarly-shaped hand-rolled
admin that nikocms's patterns (session auth, Cloudflare Access JWT
verification, draft/publish D1 model, admin shell/topbar/sidebar
composition) were deliberately built to mirror, so the two stay easy to
reconcile later.

## Storage: one table, two rows

One `content` table (`migrations/0001_content.sql`), exactly two rows:
`state='draft'` and `state='published'`, each row's `doc` column holding
the *entire* site's content as one JSON blob. Public requests read
`published`; an authenticated admin session reads `draft` instead
(`src/lib/site-content.ts`'s `getSiteContent(db, { preview: isAdmin })`) —
that branch alone is the live-preview mechanism, there's no separate
preview environment or HTML caching layer. Publishing (whole-site only, no
per-section granularity) just copies `draft` → `published`.

## Schema: `src/schemas/cms.ts`

Defines this project's content via nikocms's schema DSL
(`defineSchema`/`defineCollection`/field builders `text`/`textarea`/
`number`/`boolean`/`datetime`/`enumField`/`image`/`repeater`/`objectList`
from `src/modules/nikocms/content/models/`). Each field builder returns
both a Zod validator (the single source of truth for persistence) and the
metadata (`label`, `mediaKind`, enum `values`, repeater/objectList item
shape) that drives the generic admin UI — adding a field to the schema
never requires writing new editor UI code.

**Zod v4 gotcha:** field builders must NOT annotate their return type as
the abstract `FieldDef`/`z.ZodType` supertype, and `defineCollection`/
`defineSchema` must let TypeScript infer their return type naturally from
the real `z.object()`/`z.array()` calls rather than hand-reconstructing
Zod's generic internals — either one collapses every collection's inferred
shape to `Record<string, unknown>`.

### Current collections (12)

Singletons: `hero`, `trailer`, `about`, `banner`, `youtube`, `bottomCta`,
`socials`, `footer`. Lists: `features`, `gallery`, `pricing`, `faq`.

Collection order in `cms.ts` drives the admin sidebar's accordion order —
kept in the same top-to-bottom order the sections render in
`src/pages/index.astro`, so the sidebar reads as a table of contents.
`socials`/`footer` are the exception: site-wide settings rather than a
single on-page section, grouped at the end under the sidebar's "General"
heading (`group: "general"`) rather than interleaved with page sections.

- **`bottomCta`** is the closing "Wishlist it now" section before the
  footer — heading, body text, and an optional background image, same
  shape as `banner`.
- **`banner`** is a single full-bleed image + heading section between About
  and Features — no separate collection existed for this before; it's a
  standalone singleton rather than folded into `about` because it has its
  own image. `about` itself is a text-only editorial spread (heading + bio),
  with no image field.
- List collections may declare an optional collection-level `image` field
  alongside their `heading` (`defineCollection`'s third overload in
  `src/modules/nikocms/content/models/collection.ts`, stored as `{ heading,
  image, items }`) — for a single shared section backdrop rather than
  per-item imagery. `pricing.image` is the only user of this today (its
  full-bleed background photo).
- **`features`** answers "what" (game capabilities, not date-bound — deep
  youth academy, online multiplayer, stadium editor). `Features.astro`
  splits `items` into the flagship (`items[0]`, with its own `highlights`
  repeater for its bullet list) plus supporting pillars (everything after
  it) — curated to hold exactly what the page shows, no hidden/unused
  entries.
- There is deliberately **no separate "roadmap"/timeline collection** — one
  existed earlier (`roadmap`, plus an unmounted `Roadmap.astro`) but was
  removed outright: it had no real target dates and was pure clutter with
  nothing shown on the page. If a real roadmap becomes worth showing again,
  re-add it as its own collection rather than folding dates into
  `features`.
- **`youtube`** is channel configuration (`channelId`, `channelUrl`,
  `playlistId`, `playlistUrl`), not video content — it feeds the
  RSS-driven latest-videos grid in `src/lib/youtube.ts`, a plain `fetch()`
  against the channel's or playlist's public RSS feed (no API key), run
  server-side on every request (SSR), separate from `site-content.ts`'s
  D1-backed reads. `YouTubeLatest.astro` prefers `playlistId` when set,
  falling back to `channelId`. If the fetch fails or the ID is a
  placeholder, it returns `[]` rather than failing the request.
- **`pricing`** is "Support the Project" — there's no separate `support`
  collection; it was merged away once it held nothing but a URL that
  belonged under `socials` and a heading every other section already
  hardcodes the same way.
- **`socials`** is a fixed set of URL fields (steam/patreon/discord/
  youtube/instagram/twitter), not a list — every platform is a known,
  singular field rather than an open-ended array of `{ platform, url }`
  entries.

## Media

Every image/video field (`gallery.image`, `trailer.videoUrl`/
`posterImage`, etc.) stores an R2 object key, rendered as a same-origin
`/media/<key>` path (`getPublicMediaUrl`) and served by
`src/pages/media/[...key].ts` from the `MEDIA` R2 binding, with byte-range/
206 support for video scrubbing.
