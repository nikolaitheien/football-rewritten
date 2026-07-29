# Structured data (SEO)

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
domain never needs to be updated in two places if it changes.

`FAQPage` and `VideoObject` (trailer) are conditionally included, matching
the sections they describe (only when `faq` has items / `trailer.videoUrl`
is set); `VideoGame.screenshot` similarly only picks up gallery items once
they have real images uploaded (`ImageObject` per screenshot). `Person`
(`buildPersonNode`) is Geografifa, the creator — hardcoded (name/url/
sameAs, verified via web search against his YouTube/Patreon), not sourced
from CMS content, since it's fixed site identity rather than editable copy;
`Organization.founder` and `VideoGame.creator` both reference it by `@id`.

This set was built up across two directly-requested rounds — a deliberate,
narrow exception to the general "SEO/meta work is deferred" stance
elsewhere on this project, since it's essentially free (no sitemap/
robots.txt/OG-tag infrastructure needed). **Don't take any of this as
license to add further SEO features (sitemap, robots.txt, OG tags, more
schema types) without asking first.**
