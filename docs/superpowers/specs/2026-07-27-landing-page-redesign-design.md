# Landing page visual redesign

## Context

The site's sections are functionally complete but visually generic (default-feeling type, no icons, no motion, tiny non-interactive screenshots, a boring single-tier "coming soon" pricing section, and no footer). This redesign covers one cohesive visual system — font, icon set, motion — applied consistently, plus targeted rebuilds of Gallery, Features, YouTube, Pricing, Hero/CTAs, FAQ, and a new Footer.

This is one design because the pieces share decisions that only make sense made once: the font and icon set apply everywhere, the motion approach (CSS transitions + one shared scroll-reveal utility) is reused by every section below, and Hero/Support/Pricing are restructured together as a single monetization story.

## 1. Design foundation

**Fonts**: [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk) for headings/display, [Inter](https://fonts.google.com/specimen/Inter) for body. Self-hosted via `@fontsource/space-grotesk` + `@fontsource/inter` (no external font CDN request — keeps the fully-static site self-contained). Wired in as CSS custom properties in `src/styles/globals.css` (`--font-display`, `--font-body`) and applied via Tailwind `@theme` font tokens.

**Icons**: [Tabler Icons](https://tabler.io/icons) via `astro-icon` + `@iconify-json/tabler`. Chosen over Lucide (too common/"vibe-coded" look) — Tabler's set is large enough to cover both UI icons (check-circle, hammer, map, chevron, x/close, arrow-left/right) *and* brand logos (`tabler:brand-patreon`, `tabler:brand-steam`, `tabler:brand-discord`, `tabler:brand-x`) from one consistent visual family, so nothing needs a second icon package for brand marks. Renders as inline SVG at build time — no client-side icon JS.

**Motion**: CSS-only hover transitions (transform/border/color, ~150ms ease) on every interactive card/button/tile. Plus one small shared scroll-reveal utility: a `<script>` (loaded once in `Layout.astro`, ~20 lines, no dependency) that uses `IntersectionObserver` to add `.is-visible` to any `[data-reveal]` element as it enters the viewport; `globals.css` defines the paired `opacity`/`transform` transition. Every section below opts individual elements into this via `data-reveal`.

## 2. Hero + CTA restructure

Hero (`Hero.astro`) gains a second button so it always renders two CTAs side by side (stacking on mobile):

- **"Wishlist on Steam"** — `tabler:brand-steam` icon, dummy `#` href for now (no live Steam page yet).
- **"Support on Patreon"** — `tabler:brand-patreon` icon, links to `support.patreonUrl` (existing Tina field).

`Support.astro` is removed from `index.astro` and deleted as a component — its button is superseded by the Hero CTA above, and its only other content (`discordNote`) is already redundant with the existing FAQ entry "How can I support development?". The `support` Tina collection/content file is left in place untouched (harmless if unused; avoids an unrelated schema change) — only the component and its usage in `index.astro` are removed.

## 3. Gallery

Grid layout unchanged in structure (responsive 2/3-column grid) but every tile becomes click-to-open:

- Click (or Enter/Space when focused) opens a native `<dialog>` lightbox showing the full-size image, caption, and ←/→ buttons plus arrow-key navigation cycling through all gallery items (not just the ones on screen).
- Esc or backdrop click closes it.
- Hover state on tiles: slight scale-up + a small expand-icon overlay (`tabler:zoom-in`) so the affordance is discoverable before clicking.
- No item-count limit or carousel — works identically whether there are 3 screenshots or 30. (A carousel was explicitly ruled out per the request — auto-rotating carousels have poor conversion; this is a plain grid the user browses at their own pace, with the lightbox providing the "see it bigger" interaction instead.)

Implementation stays framework-free: a small inline `<script>` in `Gallery.astro` wires up the `<dialog>`, reading image data from `data-*` attributes already present on each rendered tile.

## 4. Features

Same status-grouped layout (Available Now / In Development / Planned). Each group heading gets a Tabler icon reflecting progress rather than a per-item custom icon:

- Available → `tabler:circle-check`
- In Development → `tabler:hammer`
- Planned → `tabler:map`

Cards get a subtle hover lift (`translateY(-2px)`) + border color shift, and opt into the shared scroll-reveal.

## 5. YouTube — two sections

Both sections use a horizontal scroll-snap row ("reel"): flex row, `overflow-x-auto`, `scroll-snap-type: x mandatory`, cards `scroll-snap-align: start`, with prev/next arrow buttons (`tabler:chevron-left`/`right`) that `scrollBy` one card width. This is manually-driven, not auto-advancing — same reasoning as the gallery carousel decision. One small shared script handles every `[data-reel]` container on the page, so both sections reuse the same ~15 lines of JS.

- **Latest Videos** (existing): unchanged data source, restyled into the reel layout.
- **Development Diary** (new): a second, visually paired section sourced from the specific playlist (`PLlEcF1V39_PWyYvpjJsgUhZ4mgTlL6hyz`) on the Geografifa channel (`UCAv6BKSKYopVNODaEROEcqA`). YouTube's public no-API-key RSS feed also serves playlists (`https://www.youtube.com/feeds/videos.xml?playlist_id=...`), so this reuses the exact same build-time-fetch approach as the existing channel feed — no API key, fails soft to `[]` on error, matching `fetchLatestVideos`'s existing behavior.

**Data model changes**:
- `src/lib/youtube.ts`: generalize the existing `feedUrl`/`parseFeed` helpers to accept either a `channel_id` or `playlist_id` query param, and add `fetchPlaylistVideos(playlistId, limit?)` alongside the existing `fetchLatestVideos`.
- `tina/collections/youtube.ts`: add `playlistId`, `playlistUrl`, `playlistHeading` fields.
- `src/content/youtube/index.json`: seed `playlistId: "PLlEcF1V39_PWyYvpjJsgUhZ4mgTlL6hyz"`, `playlistUrl: "https://www.youtube.com/playlist?list=PLlEcF1V39_PWyYvpjJsgUhZ4mgTlL6hyz"`, `playlistHeading: "Development Diary"`.
- `YouTubeLatest.astro` either grows a second reel block or the page renders two instances of a shared reel sub-component — implementation detail for the plan, not a content-model change.

## 6. Pricing — 3 cards, newly Tina-managed

`Pricing.astro` currently has no Tina collection at all (hardcoded placeholder copy). Add a `pricing` Tina collection (`tina/collections/pricing.ts`, list-type like `features`/`roadmap`) with fields: `title`, `price`, `priceSuffix` (e.g. "/mo", "one-time"), `description`, `features` (list of strings, bullet points), `badge` (optional string), `featured` (boolean), `icon` (select: `patreon` | `steam` | `none`), `ctaLabel`, `ctaUrl` (optional), `order`.

When `ctaUrl` is empty, the card renders its `badge` as a static pill instead of a button — avoids a dead `#`-href button on the two not-yet-live tiers.

Seed content (`src/content/pricing/01-preorder.json`, `02-early-access.json`, `03-full-release.json`):

1. **Pre-Order Access** (`featured: true`) — £25/mo, described as effectively a one-time pre-order (Patreon "Team Owner" tier; get a Steam key at launch). Icon `patreon`, CTA "Pre-order on Patreon" → `support.patreonUrl`.
2. **Early Access** — dummy placeholder price (e.g. £19.99), badge "Coming with Early Access," icon `steam`, no CTA (badge only).
3. **Full Release** — dummy placeholder price, marked up slightly vs. Early Access (e.g. £24.99), badge "Available on Steam at launch," icon `steam`, no CTA (badge only).

Cards: hover lift/glow, the `featured` card gets a visually distinct accent border and sits visually first/center.

`src/lib/data.ts` gains `listPricing()` following the exact pattern of `listFeatures`/`listGallery` (Tina connection query, flatMap edges, sort by `order`), plus a `CmsPricingItem` type export.

## 7. FAQ

Replace the current `<details>`/`<summary>` accordion with a JS-driven one: `<button aria-expanded>` header + content wrapper animated via the `grid-template-rows: 0fr → 1fr` technique (smooth height animation without JS measuring pixel heights, no library). Rotating chevron icon (`tabler:chevron-down`), single-item-open-at-a-time (opening one closes any other open item).

## 8. Footer (new) + removal of the standalone socials section

New `Footer.astro`, three columns (stacking on mobile):

1. Logo/wordmark + short tagline (reuses the existing site description already used for the meta description).
2. Nav — anchor links to Features / Gallery / Roadmap / Videos / Pricing / FAQ.
3. Socials — Discord/Twitter as `tabler:brand-discord`/`tabler:brand-x` icon links, sourced from the existing `socialLinks` Tina data (same data `SocialLinks.astro` already reads).

Copyright line underneath: `© {new Date().getFullYear()} Football Rewritten`.

`SocialLinks.astro`'s standalone section is removed from `index.astro` (superseded by the footer) and the component is deleted rather than left as dead code.

## Error handling

- Playlist RSS fetch fails soft to `[]`, identical to the existing channel-feed behavior — a broken/placeholder playlist ID degrades to simply not rendering the Development Diary section's video list (mirrors how `youtubeChannels` already gates rendering).
- Pricing cards with no `ctaUrl` render as non-interactive badges rather than dead `#` links.
- Gallery lightbox and FAQ accordion are pure client-side enhancements over content that's already present in the DOM — no failure mode beyond "JS didn't load," in which case they degrade to non-interactive (image tiles still visible, FAQ items readable even if not collapsible — acceptable given no JS-disabled requirement elsewhere in the project).

## Testing

No existing automated test suite in this project (static content site). Verification is manual, per existing project convention:

- `pnpm dev` and visually check each rebuilt section (Hero, Gallery, Features, both YouTube reels, Pricing, FAQ, Footer) at mobile/tablet/desktop widths, including hover states, lightbox open/close/keyboard-nav, reel scroll/arrow-buttons, and FAQ expand/collapse.
- `astro check` after any `tina/collections/*.ts` or generated-type-consuming changes (per existing project guidance on Tina's `Collection` type quirks).
- `pnpm build:local` to confirm the build succeeds end-to-end with the new Tina collection and content.

## Out of scope

- Real Steam wishlist URL and real Early Access/Full Release prices (dummy values now, swapped in later by editing Tina content — no code change needed when real values exist).
- Any further SEO/meta work (sitemap, robots.txt, OG tags) — unrelated to this redesign, and CLAUDE.md already flags that area as deferred.
- Live/contextual editing — unaffected by this change, still out per existing project decision.
