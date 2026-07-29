# Documentation guide

This folder holds the project-specific documentation that used to live
entirely in `AGENTS.md`. `AGENTS.md` itself is kept to the bare minimum an
agent needs on every task — commands plus pointers here — to save context;
everything else lives in one of these files:

- [development.md](./development.md) — running the site locally, the local
  D1/R2 setup `astro dev` needs, and Windows-specific rough edges around
  `wrangler dev` and the Cloudflare adapter's build step.
- [cms-content-model.md](./cms-content-model.md) — how content is stored
  (the D1 `content` table, draft/published states), the schema DSL in
  `src/schemas/cms.ts`, and collection-by-collection notes (what each one
  is for, and what's deliberately *not* in it).
- [cms-editor.md](./cms-editor.md) — how nikocms itself (the custom CMS
  engine in `src/modules/nikocms/`) is put together: its feature-sliced
  folder layout, the admin auth flow (session cookies + Cloudflare Access
  JWT verification), the Svelte admin UI and its field-type registry, and
  how live preview/publishing works.
- [seo.md](./seo.md) — the structured data (schema.org JSON-LD) setup:
  what's emitted, why, and the explicit scope boundary around not adding
  more SEO infrastructure without asking first.
