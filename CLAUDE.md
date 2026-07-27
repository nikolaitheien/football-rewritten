## Development

The site is wired to TinaCMS (git-based CMS — see "Content & TinaCMS" below). Local dev needs two long-running processes: Tina's local content API and the Astro dev server. Run both with:

```
pnpm dev
```

This runs `tinacms dev` and `astro dev` together via `concurrently` (see `dev:tina`/`dev:astro` in package.json for the individual commands). Note: `tinacms dev -c "astro dev"` — the wrapping pattern TinaCMS's own docs usually recommend — does **not** work in this repo, because Astro's dev server self-backgrounds by default here (it prints its "ready" banner and returns immediately, even without `--background`). That fools `tinacms dev`'s `-c` supervisor into thinking the wrapped command exited, so it tears down the local Tina API. Running them side-by-side via `concurrently` instead avoids that: Astro still self-detaches into the background as normal, and `concurrently` (unlike `tinacms dev -c`) doesn't treat that as a reason to kill its sibling process.

Because Astro self-backgrounds, stopping `pnpm dev` (Ctrl+C, or ending the task) only stops the Tina half — the Astro dev server keeps running detached and must be stopped separately with `astro dev stop` (also `astro dev status` / `astro dev logs`). Tina's local server has no background mode of its own; if it's left running, stop it by killing the process (it listens on ports 4001 and 9000).

Without `pnpm dev:tina` (or the full `pnpm dev`) running, pages that fetch Tina content (e.g. `/`) will 500, because the generated Tina client has nothing local to query.

## Content & TinaCMS

Site content (hero, trailer, about, features, gallery, roadmap, youtube [channel config], support, faq, social links) lives as JSON under `src/content/*` and is edited via TinaCMS at `/admin` — either locally (`pnpm dev` running) or, once a Tina Cloud project exists, by any invited editor with no git access needed. Schema is defined per-collection in `tina/collections/*.ts`, aggregated in `tina/config.ts`. Astro's own `src/content.config.ts` is a thin placeholder only (to stop Astro auto-generating collections) — actual page data flows through TinaCMS's generated client (`src/lib/data.ts`), not `getCollection()`.

`features` and `roadmap` are deliberately separate collections, not merged: `roadmap` answers "when" (chronological milestones — Early Access, Multiplayer Leagues), `features` answers "what" (game capabilities, not date-bound — deep youth academy, online multiplayer, stadium editor). `Features.astro` groups items by `status` (available/in-development/planned) into three sub-sections so the list stays scannable as it grows, rather than one long undifferentiated list.

The `youtube` collection's meaning changed from earlier in the project's history: it used to hold a single embedded trailer video (`videoId`/`caption`). It's now channel configuration (`primaryChannelId`, `primaryChannelUrl`, `secondaryChannelName`/`secondaryChannelUrl`) feeding the build-time RSS-driven latest-videos grid in `src/lib/youtube.ts` — a plain `fetch()` against the channel's public RSS feed at build time (no API key, not a Tina query), separate from `src/lib/data.ts` which is 100% Tina-client-based. If it fails or the channel ID is a placeholder, it returns `[]` rather than failing the build.

`trailer.videoUrl` is a plain text field, not a Tina-managed media upload — the trailer video is hosted on Cloudflare R2 (uploaded manually, not through Tina/git) since it's the one asset most likely to be large and re-uploaded over time. Every other image field (`gallery.image`, `about.photo`, `trailer.posterImage`, etc.) stays on Tina's normal git-committed media flow.

Structured data (schema.org JSON-LD) is emitted as a single `@graph` — one `<script type="application/ld+json">` in `Layout.astro`'s `<head>`, not one script per component. Node builders live in `src/lib/json-ld.ts` (`buildOrganizationNode`, `buildWebSiteNode`, `buildPersonNode`, `buildVideoGameNode`, `buildVideoObjectNode`, `buildImageObjectNode`, `buildFaqPageNode`); `index.astro` assembles the array from already-fetched page data and passes it to `Layout` via the `jsonLd` prop. `Organization`/`WebSite`/`VideoGame` use a placeholder `SITE_URL` in `json-ld.ts` — swap it for the real domain once one exists (`astro.config.mjs` has no `site` set). `FAQPage` and `VideoObject` (trailer) are conditionally included, matching the sections they describe (only when `faq` has items / `trailer.videoUrl` is set); `VideoGame.screenshot` similarly only picks up gallery items once they have real images uploaded (`ImageObject` per screenshot). `Person` (`buildPersonNode`) is Geografifa, the creator — hardcoded (name/url/sameAs, verified via web search against his YouTube/Patreon), not sourced from Tina content, since it's fixed site identity rather than editable copy; `Organization.founder` and `VideoGame.creator` both reference it by `@id`. This set (`FAQPage` originally, then `Organization`/`WebSite`/`Person`/`VideoGame`/`VideoObject`/`ImageObject`) was built up across two directly-requested rounds — a deliberate, narrow exception to the general "SEO/meta work is deferred" stance elsewhere on this project, since it's essentially free (no sitemap/robots.txt/OG-tag infrastructure needed). Don't take any of this as license to add further SEO features (sitemap, robots.txt, OG tags, more schema types) without asking first.

Tina's `Collection` type has some structural quirks that are easy to trip over — e.g. `itemProps` is valid on a list-type *field's* `ui`, but not on a collection's own top-level `ui` (`UICollection` has no such property). Run `astro check` after touching `tina/config.ts`/`tina/collections/*.ts` rather than assuming a shape.

`media.tina.mediaRoot` in `tina/config.ts` is deliberately `"uploads"`, not `""` — an empty `mediaRoot` scopes Tina's media manager to the entire `publicFolder` (`public/`), which sweeps in the built admin SPA's own JS assets (`public/admin/assets/*.js`) and lists `/admin` itself as a browsable "folder" in the media picker. Keep it scoped to a real subfolder.

There is no live/contextual editing — content changes are edited via `/admin` and only show up after Tina writes the file and the site re-renders (dev: on next request; deployed: after the next build). This was tried and dropped: TinaCMS's Astro contextual-editing support (`@tinacms/astro/experimental`) noticeably lagged in the browser and only ever covered single-document collections (not `roadmap`/`socialLinks`, which are multi-file), so it wasn't worth the added SSR requirement — see git history if it needs revisiting. The site is fully static (`output: 'static'`, no adapter) as a result.

`pnpm build` requires `PUBLIC_TINA_CLIENT_ID`/`TINA_TOKEN` (Tina Cloud credentials, see `.env.example`) since it validates against Tina Cloud. `pnpm build:local` builds without cloud credentials, for local-only testing.

Known rough edge: on Windows, `@tinacms/cli`'s build command can crash on exit with a libuv assertion (`UV_HANDLE_CLOSING`) *after* printing "Complete!" — the build output in `dist/` is valid despite the non-zero exit code. Hasn't been confirmed whether this reproduces on Linux CI runners.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
