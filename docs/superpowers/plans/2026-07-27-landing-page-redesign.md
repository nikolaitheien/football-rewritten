# Landing Page Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the landing page one cohesive visual system (font, icon set, motion) and rebuild Hero/CTAs, Gallery, Features, YouTube, Pricing, FAQ, and Footer to match, per `docs/superpowers/specs/2026-07-27-landing-page-redesign-design.md`.

**Architecture:** Astro static site, content sourced from TinaCMS-managed JSON via `src/lib/data.ts`. No client-side framework — interactivity (lightbox, accordion, reel scroll, scroll-reveal) is small vanilla-TS `<script>` blocks scoped to the component that needs them, following the existing project convention of framework-free Astro components.

**Tech Stack:** Astro 7, Tailwind CSS v4 (`@theme` tokens, no `tailwind.config.js`), TinaCMS, `@fontsource/*` (self-hosted fonts), `astro-icon` + `@iconify-json/tabler` (icons), Biome (lint/format), pnpm.

## Global Constraints

- Package manager is **pnpm** — use `pnpm add`/`pnpm dlx`, never `npm`/`yarn`.
- Tailwind v4 syntax only: theme tokens go in `@theme { --font-*: ... }` blocks in `src/styles/globals.css`, not a `tailwind.config.js` (this project has none).
- Icons: **Tabler only**, via `astro-icon` (`import { Icon } from "astro-icon/components"`, `<Icon name="tabler:...">`). Do not add Lucide or any other icon set — explicitly rejected during design.
- No auto-advancing carousels anywhere (Gallery, both YouTube reels) — all scrolling/paging is user-triggered (click/drag/keyboard), never on a timer.
- Every new Tina collection field, and every task that touches `tina/collections/*.ts` or `tina/config.ts`, must be followed by `pnpm astro check` (per CLAUDE.md: Tina's `Collection` type has structural quirks that are easy to get wrong silently) and `pnpm build:local` (regenerates Tina's client/types via codegen and performs a full static build with no cloud credentials required).
- Before every commit: run `pnpm write` (Biome auto-format + lint fix) so formatting matches the project's existing Biome config (2-space indent, double quotes, trailing commas) regardless of how code is drafted in this plan.
- Follow existing component conventions: `Props` interface per component, conditional render on truthy data (`{ data && (...) }` / `{ items.length > 0 && (...) }`), Tailwind utility classes inline (no CSS modules), `id="..."` anchors on top-level `<section>` for footer/nav linking.
- This project has no automated test suite (static content site) — "testing" per task means `pnpm astro check`, `pnpm write`, `pnpm build:local`, and a manual visual check via `pnpm dev` (see CLAUDE.md's two-process dev setup). Do not introduce a test framework as part of this plan.
- Known Windows rough edge (per CLAUDE.md): `pnpm build:local` can print `Complete!` and finish writing `dist/` correctly, then still exit non-zero due to a `@tinacms/cli` libuv assertion on process exit. If a `build:local` step appears to "fail," check whether `Complete!` was printed before the crash — if so, treat the build as passing rather than debugging a non-issue.

---

## Task 1: Self-hosted fonts (Space Grotesk + Inter)

**Files:**
- Modify: `package.json` (new dependencies)
- Modify: `src/layouts/Layout.astro` (font imports, apply body font)
- Modify: `src/styles/globals.css` (font theme tokens + heading font rule)

**Interfaces:**
- Produces: Tailwind theme tokens `--font-display` (Space Grotesk) and `--font-sans` (Inter), usable anywhere as `font-display`/`font-sans` utility classes. All `h1`/`h2`/`h3` elements site-wide automatically render in `--font-display` via a base-layer rule (no per-component class edits needed).

- [ ] **Step 1: Install font packages**

```bash
pnpm add @fontsource/space-grotesk @fontsource/inter
```

- [ ] **Step 2: Import font weights in Layout.astro**

In `src/layouts/Layout.astro`, add these imports above the existing `import "../styles/globals.css";` line:

```astro
---
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "../styles/globals.css";

interface Props {
	title?: string;
	description?: string;
	jsonLd?: Record<string, unknown>[];
}
```

- [ ] **Step 3: Add font theme tokens and base heading rule in globals.css**

In `src/styles/globals.css`, add inside the existing `@theme { ... }` block (after the `--color-accent-950` line):

```css
  --font-display: "Space Grotesk", ui-sans-serif, system-ui, sans-serif;
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
```

Then, after the closing `}` of the `@theme` block, add:

```css
@layer base {
  h1,
  h2,
  h3 {
    font-family: var(--font-display);
  }
}
```

- [ ] **Step 4: Apply body font in Layout.astro**

In `src/layouts/Layout.astro`, change:

```astro
<body class="bg-black text-white">
```

to:

```astro
<body class="bg-black text-white font-sans">
```

- [ ] **Step 5: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed with no errors.

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-lock.yaml src/layouts/Layout.astro src/styles/globals.css
git commit -m "Add self-hosted Space Grotesk/Inter fonts as the site's type system"
```

---

## Task 2: Scroll-reveal utility

**Files:**
- Create: `src/scripts/reveal.ts`
- Modify: `src/styles/globals.css` (reveal transition CSS)
- Modify: `src/layouts/Layout.astro` (include the script)
- Modify: `src/components/Hero.astro` (first consumer, proves it works)

**Interfaces:**
- Produces: any element with a `data-reveal` attribute anywhere on the page fades/slides in the first time it scrolls into view. Every later task that adds new markup opts elements into this via `data-reveal` — no further script changes needed.

- [ ] **Step 1: Create the reveal script**

Create `src/scripts/reveal.ts`:

```ts
function initReveal() {
	const els = document.querySelectorAll<HTMLElement>("[data-reveal]");
	if (els.length === 0) return;

	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) {
					entry.target.classList.add("is-visible");
					observer.unobserve(entry.target);
				}
			}
		},
		{ threshold: 0.15 },
	);

	for (const el of els) observer.observe(el);
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", initReveal);
} else {
	initReveal();
}
```

- [ ] **Step 2: Add reveal transition CSS**

In `src/styles/globals.css`, after the `@layer base { ... }` block added in Task 1, add:

```css
[data-reveal] {
  opacity: 0;
  transform: translateY(12px);
  transition:
    opacity 0.5s ease,
    transform 0.5s ease;
}

[data-reveal].is-visible {
  opacity: 1;
  transform: translateY(0);
}

@media (prefers-reduced-motion: reduce) {
  [data-reveal] {
    opacity: 1;
    transform: none;
    transition: none;
  }
}
```

- [ ] **Step 3: Include the script in Layout.astro**

In `src/layouts/Layout.astro`, add the script tag right after `<slot />`:

```astro
		<slot />
		<script src="../scripts/reveal.ts"></script>
	</body>
```

- [ ] **Step 4: Add `data-reveal` to the Hero heading as first consumer**

In `src/components/Hero.astro`, change:

```astro
			<h1 class="text-4xl font-bold sm:text-6xl">{data.heading}</h1>
```

to:

```astro
			<h1 class="text-4xl font-bold sm:text-6xl" data-reveal>{data.heading}</h1>
```

- [ ] **Step 5: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed. Manually: run `pnpm dev`, load the homepage, reload with the hero scrolled out of view, scroll down to it — the heading should fade/slide in once.

- [ ] **Step 6: Commit**

```bash
git add src/scripts/reveal.ts src/styles/globals.css src/layouts/Layout.astro src/components/Hero.astro
git commit -m "Add shared scroll-reveal utility, wire up on Hero heading"
```

---

## Task 3: astro-icon (Tabler) + Hero CTA restructure

**Files:**
- Modify: `package.json` (new dependencies)
- Modify: `astro.config.mjs` (register icon integration)
- Modify: `src/components/Hero.astro` (two CTAs with icons)
- Modify: `src/pages/index.astro` (pass `support` prop to Hero)
- Modify: `tina/collections/hero.ts` (update `ctaUrl` field description — blank now shows a dummy link, not "Coming Soon")

**Interfaces:**
- Consumes: `CmsSupport` type and `getSupport()` from `src/lib/data.ts` (already exist, unchanged).
- Produces: `<Icon name="tabler:..." />` usable from `astro-icon/components` in every subsequent task. `Hero` now takes a `support?: CmsSupport | null` prop.

- [ ] **Step 1: Install astro-icon and the Tabler icon set**

```bash
pnpm add astro-icon @iconify-json/tabler
```

- [ ] **Step 2: Register the icon integration**

In `astro.config.mjs`:

```js
import tailwindcss from "@tailwindcss/vite";
import tina from "@tinacms/astro/integration";
import { tinaAdminDevRedirect } from "@tinacms/astro/vite";
import icon from "astro-icon";
import { defineConfig } from "astro/config";

export default defineConfig({
  integrations: [tina(), icon()],

  vite: {
    plugins: [tailwindcss(), tinaAdminDevRedirect()],
  },
});
```

- [ ] **Step 3: Rewrite Hero.astro with two CTAs**

Replace the full contents of `src/components/Hero.astro`:

```astro
---
import { Icon } from "astro-icon/components";
import type { CmsHero, CmsSupport } from "../lib/data";

interface Props {
	data?: CmsHero | null;
	support?: CmsSupport | null;
}

const { data, support } = Astro.props;
---

{
	data && (
		<section id="hero" class="mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 py-24 text-center">
			<h1 class="text-4xl font-bold sm:text-6xl" data-reveal>{data.heading}</h1>
			{data.subheading && (
				<p class="text-lg text-gray-400" data-reveal>
					{data.subheading}
				</p>
			)}
			<div class="flex flex-col gap-4 sm:flex-row" data-reveal>
				<a
					href={data.ctaUrl || "#"}
					class="flex items-center justify-center gap-2 rounded-md bg-brand-500 px-6 py-3 font-semibold text-black transition-all hover:scale-105 hover:bg-brand-400"
				>
					<Icon name="tabler:brand-steam" class="h-5 w-5" />
					{data.ctaLabel || "Wishlist on Steam"}
				</a>
				{support?.patreonUrl && (
					<a
						href={support.patreonUrl}
						target="_blank"
						rel="noreferrer"
						class="flex items-center justify-center gap-2 rounded-md border border-gray-700 px-6 py-3 font-semibold transition-all hover:scale-105 hover:border-brand-400 hover:text-brand-400"
					>
						<Icon name="tabler:brand-patreon" class="h-5 w-5" />
						Support on Patreon
					</a>
				)}
			</div>
		</section>
	)
}
```

- [ ] **Step 4: Pass `support` prop from index.astro**

In `src/pages/index.astro`, change:

```astro
	<Hero data={hero} />
```

to:

```astro
	<Hero data={hero} support={support} />
```

- [ ] **Step 5: Update the Tina field description for the now-always-linked CTA**

In `tina/collections/hero.ts`, change:

```ts
    {
      type: "string",
      name: "ctaUrl",
      label: "Steam Wishlist URL",
      description:
        "Leave blank to show a 'Coming Soon' badge instead of a link.",
    },
```

to:

```ts
    {
      type: "string",
      name: "ctaUrl",
      label: "Steam Wishlist URL",
      description:
        "Leave blank to link to '#' as a placeholder until the Steam page exists.",
    },
```

- [ ] **Step 6: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed. Manually: `pnpm dev`, confirm the hero shows two buttons side by side (stacked on mobile width) each with a brand icon, and that the Patreon button only renders because `support.patreonUrl` is set in `src/content/support/index.json`.

- [ ] **Step 7: Commit**

```bash
git add package.json pnpm-lock.yaml astro.config.mjs src/components/Hero.astro src/pages/index.astro tina/collections/hero.ts
git commit -m "Add Tabler icons via astro-icon, restructure Hero into two CTAs"
```

---

## Task 4: Remove the standalone Support section

**Files:**
- Delete: `src/components/Support.astro`
- Modify: `src/pages/index.astro` (remove import + usage)

**Interfaces:**
- Consumes: nothing new. `support` data is still fetched in `index.astro` (needed by Hero from Task 3, and by Pricing later) — only the standalone section and its component are removed.

- [ ] **Step 1: Remove Support from index.astro**

In `src/pages/index.astro`, remove this import line:

```astro
import Support from "../components/Support.astro";
```

and remove this usage line:

```astro
	<Support data={support} />
```

- [ ] **Step 2: Delete the component**

```bash
git rm src/components/Support.astro
```

- [ ] **Step 3: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed (no leftover references to the deleted component).

- [ ] **Step 4: Commit**

```bash
git add src/pages/index.astro
git commit -m "Remove standalone Support section (superseded by Hero's Patreon CTA)"
```

---

## Task 5: Gallery lightbox

**Files:**
- Modify: `src/components/Gallery.astro`

**Interfaces:**
- Consumes: `CmsGalleryItem[]` (unchanged shape), `Icon` from `astro-icon/components` (Task 3).
- Produces: no new exports — self-contained component behavior change only.

- [ ] **Step 1: Rewrite Gallery.astro with click-to-open lightbox**

Replace the full contents of `src/components/Gallery.astro`:

```astro
---
import { Icon } from "astro-icon/components";
import type { CmsGalleryItem } from "../lib/data";

interface Props {
	items: CmsGalleryItem[];
}

const { items } = Astro.props;

const imageIndexByItem = new Map<CmsGalleryItem, number>();
items
	.filter((item) => item.image)
	.forEach((item, index) => imageIndexByItem.set(item, index));
---

{
	items.length > 0 && (
		<section id="gallery" class="mx-auto max-w-5xl px-6 py-16">
			<h2 class="mb-8 text-center text-2xl font-bold" data-reveal>
				Screenshots
			</h2>
			<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{items.map((item) =>
					item.image ? (
						<button
							type="button"
							class="group relative overflow-hidden rounded-lg"
							data-gallery-trigger
							data-index={imageIndexByItem.get(item)}
							data-reveal
						>
							<img
								src={item.image}
								alt={item.alt}
								class="aspect-video w-full rounded-lg object-cover transition-transform duration-300 group-hover:scale-105"
							/>
							<span class="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-200 group-hover:bg-black/40 group-hover:opacity-100">
								<Icon name="tabler:zoom-in" class="h-8 w-8 text-white" />
							</span>
							{item.caption && <span class="sr-only">{item.caption}</span>}
						</button>
					) : (
						<div
							class="flex aspect-video w-full items-center justify-center rounded-lg border border-dashed border-gray-700 text-sm text-gray-500"
							data-reveal
						>
							{item.caption || "Coming soon"}
						</div>
					),
				)}
			</div>

			<dialog
				id="gallery-lightbox"
				class="max-w-3xl rounded-lg bg-zinc-900 p-0 backdrop:bg-black/80"
			>
				<div class="relative">
					<button
						type="button"
						data-gallery-close
						class="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white transition-colors hover:bg-black/80"
						aria-label="Close"
					>
						<Icon name="tabler:x" class="h-5 w-5" />
					</button>
					<button
						type="button"
						data-gallery-prev
						class="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white transition-colors hover:bg-black/80"
						aria-label="Previous image"
					>
						<Icon name="tabler:chevron-left" class="h-5 w-5" />
					</button>
					<button
						type="button"
						data-gallery-next
						class="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white transition-colors hover:bg-black/80"
						aria-label="Next image"
					>
						<Icon name="tabler:chevron-right" class="h-5 w-5" />
					</button>
					<img
						data-gallery-image
						src=""
						alt=""
						class="max-h-[80vh] w-full rounded-lg object-contain"
					/>
					<p data-gallery-caption class="p-4 text-sm text-gray-400" />
				</div>
			</dialog>
		</section>
	)
}

<script>
	interface GalleryImage {
		src: string;
		alt: string;
		caption: string;
	}

	function initGalleryLightbox() {
		const dialog = document.querySelector<HTMLDialogElement>("#gallery-lightbox");
		const triggers = document.querySelectorAll<HTMLButtonElement>("[data-gallery-trigger]");
		if (!dialog || triggers.length === 0) return;

		const images: GalleryImage[] = Array.from(triggers).map((trigger) => {
			const img = trigger.querySelector("img");
			return {
				src: img?.getAttribute("src") ?? "",
				alt: img?.getAttribute("alt") ?? "",
				caption: trigger.querySelector(".sr-only")?.textContent ?? "",
			};
		});

		const imageEl = dialog.querySelector<HTMLImageElement>("[data-gallery-image]");
		const captionEl = dialog.querySelector<HTMLParagraphElement>("[data-gallery-caption]");
		let currentIndex = 0;

		function show(index: number) {
			currentIndex = (index + images.length) % images.length;
			const image = images[currentIndex];
			if (imageEl) {
				imageEl.src = image.src;
				imageEl.alt = image.alt;
			}
			if (captionEl) captionEl.textContent = image.caption;
		}

		for (const trigger of triggers) {
			trigger.addEventListener("click", () => {
				show(Number(trigger.dataset.index));
				dialog.showModal();
			});
		}

		dialog.querySelector("[data-gallery-close]")?.addEventListener("click", () => dialog.close());
		dialog.querySelector("[data-gallery-prev]")?.addEventListener("click", () => show(currentIndex - 1));
		dialog.querySelector("[data-gallery-next]")?.addEventListener("click", () => show(currentIndex + 1));

		dialog.addEventListener("click", (event) => {
			if (event.target === dialog) dialog.close();
		});

		dialog.addEventListener("keydown", (event) => {
			if (event.key === "ArrowLeft") show(currentIndex - 1);
			if (event.key === "ArrowRight") show(currentIndex + 1);
		});
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", initGalleryLightbox);
	} else {
		initGalleryLightbox();
	}
</script>
```

- [ ] **Step 2: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed. Manually: `pnpm dev`, click a screenshot — a lightbox opens with the full image; ←/→ navigate between images; Esc and backdrop click close it.

- [ ] **Step 3: Commit**

```bash
git add src/components/Gallery.astro
git commit -m "Add click-to-open lightbox to Gallery, drop tiny-fixed-size tiles"
```

---

## Task 6: Features status icons

**Files:**
- Modify: `src/components/Features.astro`

**Interfaces:**
- Consumes: `CmsFeatureItem[]` (unchanged shape), `Icon` from `astro-icon/components`.

- [ ] **Step 1: Add icons and hover/reveal treatment**

Replace the full contents of `src/components/Features.astro`:

```astro
---
import { Icon } from "astro-icon/components";
import type { CmsFeatureItem } from "../lib/data";

interface Props {
	items: CmsFeatureItem[];
}

const { items } = Astro.props;

const groups: { status: string; label: string; icon: string }[] = [
	{ status: "available", label: "Available Now", icon: "tabler:circle-check" },
	{ status: "in-development", label: "In Development", icon: "tabler:hammer" },
	{ status: "planned", label: "Planned", icon: "tabler:map" },
];
---

{
	items.length > 0 && (
		<section id="features" class="mx-auto max-w-5xl px-6 py-16">
			<h2 class="mb-8 text-center text-2xl font-bold" data-reveal>
				Features
			</h2>
			<div class="flex flex-col gap-10">
				{groups.map(({ status, label, icon }) => {
					const groupItems = items.filter((item) => item.status === status);
					return (
						groupItems.length > 0 && (
							<div>
								<h3 class="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-accent-400">
									<Icon name={icon} class="h-4 w-4" />
									{label}
								</h3>
								<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
									{groupItems.map((item) => (
										<div
											class="rounded-lg border border-gray-700 p-4 transition-all hover:-translate-y-1 hover:border-gray-500"
											data-reveal
										>
											<p class="font-semibold">{item.title}</p>
											{item.description && (
												<p class="mt-1 text-sm text-gray-400">{item.description}</p>
											)}
										</div>
									))}
								</div>
							</div>
						)
					);
				})}
			</div>
		</section>
	)
}
```

- [ ] **Step 2: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed. Manually: `pnpm dev`, confirm each status group heading shows its icon, and cards lift on hover.

- [ ] **Step 3: Commit**

```bash
git add src/components/Features.astro
git commit -m "Add progress-status icons and hover treatment to Features"
```

---

## Task 7: `fetchPlaylistVideos` in the YouTube feed helper

**Files:**
- Modify: `src/lib/youtube.ts`

**Interfaces:**
- Consumes: nothing new.
- Produces: `fetchPlaylistVideos(playlistId: string | null | undefined, limit = 6): Promise<YoutubeFeedVideo[]>`, sibling to the existing `fetchLatestVideos` (signature and fail-soft-to-`[]` behavior unchanged). Both are consumed by Task 9.

- [ ] **Step 1: Generalize the feed URL builder and add fetchPlaylistVideos**

Replace the full contents of `src/lib/youtube.ts`:

```ts
/**
 * Build-time fetch of a YouTube channel or playlist's public RSS feed. No API
 * key, runs server-side during `astro build` (no CORS). Not a Tina query.
 */
export interface YoutubeFeedVideo {
  id: string;
  title: string;
  publishedAt: string;
  thumbnailUrl: string;
}

function feedUrl(param: { channelId: string } | { playlistId: string }): string {
  const query =
    "channelId" in param
      ? `channel_id=${encodeURIComponent(param.channelId)}`
      : `playlist_id=${encodeURIComponent(param.playlistId)}`;
  return `https://www.youtube.com/feeds/videos.xml?${query}`;
}

async function fetchFeed(url: string, limit: number): Promise<YoutubeFeedVideo[]> {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    return parseFeed(await res.text()).slice(0, limit);
  } catch {
    return [];
  }
}

export function fetchLatestVideos(
  channelId: string | null | undefined,
  limit = 6,
): Promise<YoutubeFeedVideo[]> {
  if (!channelId) return Promise.resolve([]);
  return fetchFeed(feedUrl({ channelId }), limit);
}

export function fetchPlaylistVideos(
  playlistId: string | null | undefined,
  limit = 6,
): Promise<YoutubeFeedVideo[]> {
  if (!playlistId) return Promise.resolve([]);
  return fetchFeed(feedUrl({ playlistId }), limit);
}

function parseFeed(xml: string): YoutubeFeedVideo[] {
  const videos: YoutubeFeedVideo[] = [];
  for (const entry of xml.split("<entry>").slice(1)) {
    const id = entry.match(/<yt:videoId>(.*?)<\/yt:videoId>/)?.[1];
    const title = entry.match(/<title>(.*?)<\/title>/)?.[1];
    const publishedAt = entry.match(/<published>(.*?)<\/published>/)?.[1];
    if (!id || !title || !publishedAt) continue;
    videos.push({
      id,
      title,
      publishedAt,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    });
  }
  return videos;
}
```

- [ ] **Step 2: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed — `fetchLatestVideos`'s existing call site in `src/pages/index.astro` still type-checks unchanged.

- [ ] **Step 3: Commit**

```bash
git add src/lib/youtube.ts
git commit -m "Generalize YouTube feed fetch to support playlist feeds"
```

---

## Task 8: Playlist fields on the youtube Tina collection + content seed

**Files:**
- Modify: `tina/collections/youtube.ts`
- Modify: `src/content/youtube/index.json`

**Interfaces:**
- Produces: `CmsYoutubeChannels` (Tina-generated type, unchanged export path) gains `playlistId`, `playlistUrl`, `playlistHeading` string fields, consumed by Task 9.

- [ ] **Step 1: Add playlist fields to the Tina collection**

In `tina/collections/youtube.ts`, add after the `secondaryChannelUrl` field (before the closing `],`):

```ts
    {
      type: "string",
      name: "playlistId",
      label: "Featured Playlist ID",
      description:
        "The PL... playlist ID (from a playlist URL's ?list= param). Used to fetch that playlist's videos via the public RSS feed at build time.",
    },
    {
      type: "string",
      name: "playlistUrl",
      label: "Featured Playlist URL",
      description: '"Watch the full playlist" link target.',
    },
    {
      type: "string",
      name: "playlistHeading",
      label: "Featured Playlist Heading",
      description: 'e.g. "Development Diary"',
    },
```

- [ ] **Step 2: Seed the playlist content**

Replace the full contents of `src/content/youtube/index.json`:

```json
{
  "heading": "Latest Videos",
  "primaryChannelName": "Football Rewritten",
  "primaryChannelId": "UCxDZUul6Jkc4OrVhcsvTFOA",
  "primaryChannelUrl": "https://www.youtube.com/@footballrewrittengame",
  "secondaryChannelName": "Geografifa",
  "secondaryChannelUrl": "https://www.youtube.com/@PLACEHOLDER",
  "playlistId": "PLlEcF1V39_PWyYvpjJsgUhZ4mgTlL6hyz",
  "playlistUrl": "https://www.youtube.com/playlist?list=PLlEcF1V39_PWyYvpjJsgUhZ4mgTlL6hyz",
  "playlistHeading": "Development Diary"
}
```

- [ ] **Step 3: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed — `build:local` regenerates Tina's types/client to include the new fields.

- [ ] **Step 4: Commit**

```bash
git add tina/collections/youtube.ts src/content/youtube/index.json
git commit -m "Add featured-playlist fields to youtube collection, seed dev-diary playlist"
```

---

## Task 9: VideoReel component + two-section YouTube layout

**Files:**
- Create: `src/components/VideoReel.astro`
- Modify: `src/components/YouTubeLatest.astro`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `YoutubeFeedVideo[]` (Task 7), `CmsYoutubeChannels` with playlist fields (Task 8), `fetchPlaylistVideos` (Task 7).
- Produces: `VideoReel` Astro component, props `{ reelId: string; heading: string; videos: YoutubeFeedVideo[]; viewAllUrl?: string | null; viewAllLabel?: string | null }`. `YouTubeLatest` gains a `playlistVideos: YoutubeFeedVideo[]` prop.

- [ ] **Step 1: Create the VideoReel component**

Create `src/components/VideoReel.astro`:

```astro
---
import { Icon } from "astro-icon/components";
import type { YoutubeFeedVideo } from "../lib/youtube";

interface Props {
	reelId: string;
	heading: string;
	videos: YoutubeFeedVideo[];
	viewAllUrl?: string | null;
	viewAllLabel?: string | null;
}

const { reelId, heading, videos, viewAllUrl, viewAllLabel } = Astro.props;
---

{
	videos.length > 0 && (
		<div data-reveal>
			<div class="mb-4 flex items-center justify-between">
				<h3 class="text-lg font-semibold">{heading}</h3>
				<div class="flex gap-2">
					<button
						type="button"
						data-reel-prev={reelId}
						class="rounded-full border border-gray-700 p-2 transition-colors hover:border-gray-500"
						aria-label={`Scroll ${heading} left`}
					>
						<Icon name="tabler:chevron-left" class="h-4 w-4" />
					</button>
					<button
						type="button"
						data-reel-next={reelId}
						class="rounded-full border border-gray-700 p-2 transition-colors hover:border-gray-500"
						aria-label={`Scroll ${heading} right`}
					>
						<Icon name="tabler:chevron-right" class="h-4 w-4" />
					</button>
				</div>
			</div>
			<div id={reelId} data-reel class="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
				{videos.map((video) => (
					<a
						href={`https://www.youtube.com/watch?v=${video.id}`}
						target="_blank"
						rel="noreferrer"
						class="group w-64 shrink-0 snap-start"
					>
						<img
							src={video.thumbnailUrl}
							alt=""
							class="aspect-video w-full rounded-lg object-cover transition-transform duration-300 group-hover:scale-105"
						/>
						<p class="mt-2 text-sm font-medium group-hover:text-brand-400">{video.title}</p>
					</a>
				))}
			</div>
			{viewAllUrl && (
				<a
					href={viewAllUrl}
					target="_blank"
					rel="noreferrer"
					class="mt-4 inline-block rounded-md border border-gray-700 px-4 py-2 text-sm transition-colors hover:border-gray-500"
				>
					{viewAllLabel}
				</a>
			)}
		</div>
	)
}

<script>
	function initReels() {
		const prevButtons = document.querySelectorAll<HTMLButtonElement>("[data-reel-prev]");
		const nextButtons = document.querySelectorAll<HTMLButtonElement>("[data-reel-next]");

		function scrollReel(id: string, direction: 1 | -1) {
			const reel = document.getElementById(id);
			if (!reel) return;
			const card = reel.querySelector<HTMLElement>(":scope > *");
			const distance = (card?.offsetWidth ?? 256) + 16;
			reel.scrollBy({ left: distance * direction, behavior: "smooth" });
		}

		for (const button of prevButtons) {
			const id = button.dataset.reelPrev;
			if (id) button.addEventListener("click", () => scrollReel(id, -1));
		}
		for (const button of nextButtons) {
			const id = button.dataset.reelNext;
			if (id) button.addEventListener("click", () => scrollReel(id, 1));
		}
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", initReels);
	} else {
		initReels();
	}
</script>
```

- [ ] **Step 2: Rebuild YouTubeLatest.astro around two reels**

Replace the full contents of `src/components/YouTubeLatest.astro`:

```astro
---
import VideoReel from "./VideoReel.astro";
import type { CmsYoutubeChannels } from "../lib/data";
import type { YoutubeFeedVideo } from "../lib/youtube";

interface Props {
	data?: CmsYoutubeChannels | null;
	videos: YoutubeFeedVideo[];
	playlistVideos: YoutubeFeedVideo[];
}

const { data, videos, playlistVideos } = Astro.props;
---

{
	data && (
		<section id="videos" class="mx-auto max-w-5xl px-6 py-16">
			{data.heading && (
				<h2 class="mb-8 text-center text-2xl font-bold" data-reveal>
					{data.heading}
				</h2>
			)}
			<div class="flex flex-col gap-10">
				<VideoReel
					reelId="reel-latest"
					heading="Latest Videos"
					videos={videos}
					viewAllUrl={data.primaryChannelUrl}
					viewAllLabel={`View all on ${data.primaryChannelName || "YouTube"}`}
				/>
				<VideoReel
					reelId="reel-devdiary"
					heading={data.playlistHeading || "Development Diary"}
					videos={playlistVideos}
					viewAllUrl={data.playlistUrl}
					viewAllLabel="Watch the full playlist"
				/>
			</div>
			{data.secondaryChannelUrl && (
				<div class="mt-8 text-center">
					<a
						href={data.secondaryChannelUrl}
						target="_blank"
						rel="noreferrer"
						class="rounded-md border border-gray-700 px-4 py-2 text-sm transition-colors hover:border-gray-500"
					>
						Also check out {data.secondaryChannelName || "our other channel"}
					</a>
				</div>
			)}
		</section>
	)
}
```

- [ ] **Step 3: Fetch and pass playlist videos in index.astro**

In `src/pages/index.astro`, change the youtube import:

```astro
import { fetchLatestVideos } from "../lib/youtube";
```

to:

```astro
import { fetchLatestVideos, fetchPlaylistVideos } from "../lib/youtube";
```

Change:

```astro
const videos = await fetchLatestVideos(youtubeChannels?.primaryChannelId);
```

to:

```astro
const videos = await fetchLatestVideos(youtubeChannels?.primaryChannelId);
const playlistVideos = await fetchPlaylistVideos(youtubeChannels?.playlistId);
```

Change:

```astro
	<YouTubeLatest data={youtubeChannels} videos={videos} />
```

to:

```astro
	<YouTubeLatest data={youtubeChannels} videos={videos} playlistVideos={playlistVideos} />
```

- [ ] **Step 4: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed — `build:local` performs a real network fetch of the Geografifa playlist's public RSS feed at build time, so this also confirms the playlist ID is valid and returns videos. Manually: `pnpm dev`, confirm two horizontally-scrollable "Latest Videos" and "Development Diary" rows, each with working prev/next arrow buttons.

- [ ] **Step 5: Commit**

```bash
git add src/components/VideoReel.astro src/components/YouTubeLatest.astro src/pages/index.astro
git commit -m "Add VideoReel component, split YouTube section into Latest Videos + Development Diary reels"
```

---

## Task 10: `pricing` Tina collection + seed content

**Files:**
- Create: `tina/collections/pricing.ts`
- Modify: `tina/config.ts` (register the collection)
- Create: `src/content/pricing/01-preorder.json`
- Create: `src/content/pricing/02-early-access.json`
- Create: `src/content/pricing/03-full-release.json`

**Interfaces:**
- Produces: a `pricing` Tina collection queryable as `client.queries.pricingConnection()`, consumed by Task 11.

- [ ] **Step 1: Create the pricing collection schema**

Create `tina/collections/pricing.ts`:

```ts
import type { Collection } from "tinacms";

export const PricingCollection: Collection = {
  name: "pricing",
  label: "Pricing Tiers",
  path: "src/content/pricing",
  format: "json",
  fields: [
    { type: "string", name: "title", label: "Title", required: true },
    { type: "string", name: "price", label: "Price", required: true },
    {
      type: "string",
      name: "priceSuffix",
      label: "Price Suffix",
      description: 'e.g. "/mo" or "one-time"',
    },
    {
      type: "string",
      name: "description",
      label: "Description",
      ui: { component: "textarea" },
    },
    {
      type: "string",
      name: "features",
      label: "Features",
      list: true,
    },
    {
      type: "string",
      name: "badge",
      label: "Badge",
      description: 'e.g. "Available Now" or "Coming with Early Access"',
    },
    {
      type: "boolean",
      name: "featured",
      label: "Featured",
      description: "Highlight this card visually.",
    },
    {
      type: "string",
      name: "icon",
      label: "Icon",
      options: ["patreon", "steam", "none"],
    },
    { type: "string", name: "ctaLabel", label: "CTA Label" },
    {
      type: "string",
      name: "ctaUrl",
      label: "CTA URL",
      description: "Leave blank to show only the badge, with no button.",
    },
    {
      type: "number",
      name: "order",
      label: "Order",
      description: "Lower numbers appear first.",
    },
  ],
};
```

- [ ] **Step 2: Register the collection**

In `tina/config.ts`, add the import:

```ts
import { PricingCollection } from "./collections/pricing";
```

and add `PricingCollection` to the `schema.collections` array (after `YoutubeCollection`, before `SupportCollection`):

```ts
      YoutubeCollection,
      PricingCollection,
      SupportCollection,
```

- [ ] **Step 3: Seed the three pricing tiers**

Create `src/content/pricing/01-preorder.json`:

```json
{
  "title": "Pre-Order Access",
  "price": "£25",
  "priceSuffix": "/mo",
  "description": "Back development now on the \"Team Owner\" Patreon tier. Effectively a one-time pre-order — subscribe for a single month and you'll receive a Steam key when the game launches.",
  "features": [
    "Steam key at launch",
    "Private Discord access",
    "Dev updates as they happen"
  ],
  "badge": "Available Now",
  "featured": true,
  "icon": "patreon",
  "ctaLabel": "Pre-order on Patreon",
  "ctaUrl": "https://www.patreon.com/PLACEHOLDER_REPLACE_ME",
  "order": 1
}
```

Create `src/content/pricing/02-early-access.json`:

```json
{
  "title": "Early Access",
  "price": "£19.99",
  "priceSuffix": "one-time",
  "description": "Placeholder pricing for when the game reaches Steam Early Access.",
  "features": ["Full Early Access build", "Future updates included"],
  "badge": "Coming with Early Access",
  "featured": false,
  "icon": "steam",
  "ctaLabel": "",
  "ctaUrl": "",
  "order": 2
}
```

Create `src/content/pricing/03-full-release.json`:

```json
{
  "title": "Full Release",
  "price": "£24.99",
  "priceSuffix": "one-time",
  "description": "Placeholder pricing for the full 1.0 release on Steam.",
  "features": ["Full 1.0 release", "All Early Access updates included"],
  "badge": "Available on Steam at launch",
  "featured": false,
  "icon": "steam",
  "ctaLabel": "",
  "ctaUrl": "",
  "order": 3
}
```

- [ ] **Step 4: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed — `build:local` regenerates Tina's client/types to include `pricingConnection`.

- [ ] **Step 5: Commit**

```bash
git add tina/collections/pricing.ts tina/config.ts src/content/pricing
git commit -m "Add pricing Tina collection, seed pre-order/early-access/full-release tiers"
```

---

## Task 11: `listPricing()` data loader

**Files:**
- Modify: `src/lib/data.ts`

**Interfaces:**
- Consumes: `client.queries.pricingConnection()` (generated by Task 10).
- Produces: `listPricing(): Promise<CmsPricingItem[]>` and `CmsPricingItem` type, following the exact pattern of `listFeatures`/`CmsFeatureItem`. Consumed by Task 12.

- [ ] **Step 1: Add the loader and type**

In `src/lib/data.ts`, add after `listFaq`:

```ts
export async function listPricing() {
  const result = await client.queries.pricingConnection();
  return (result.data.pricingConnection.edges ?? [])
    .flatMap((edge) => (edge?.node ? [edge.node] : []))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
```

and add after the `CmsFaqItem` type export at the bottom of the file:

```ts
export type CmsPricingItem = Awaited<ReturnType<typeof listPricing>>[number];
```

- [ ] **Step 2: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed.

- [ ] **Step 3: Commit**

```bash
git add src/lib/data.ts
git commit -m "Add listPricing() data loader"
```

---

## Task 12: Rebuild Pricing.astro as 3 cards

**Files:**
- Modify: `src/components/Pricing.astro`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `CmsPricingItem[]` from `listPricing()` (Task 11), `Icon` from `astro-icon/components`.

- [ ] **Step 1: Rewrite Pricing.astro**

Replace the full contents of `src/components/Pricing.astro`:

```astro
---
import { Icon } from "astro-icon/components";
import type { CmsPricingItem } from "../lib/data";

interface Props {
	items: CmsPricingItem[];
}

const { items } = Astro.props;

const iconNames: Record<string, string> = {
	patreon: "tabler:brand-patreon",
	steam: "tabler:brand-steam",
};
---

{
	items.length > 0 && (
		<section id="pricing" class="mx-auto max-w-5xl px-6 py-16">
			<h2 class="mb-8 text-center text-2xl font-bold" data-reveal>
				Pricing
			</h2>
			<div class="grid gap-6 sm:grid-cols-3">
				{items.map((item) => (
					<div
						class={`flex flex-col rounded-lg border p-6 transition-all hover:-translate-y-1 ${
							item.featured
								? "border-brand-400 bg-brand-500/5 shadow-lg shadow-brand-500/10"
								: "border-gray-700 hover:border-gray-500"
						}`}
						data-reveal
					>
						<div class="flex items-center justify-between">
							{item.icon && item.icon !== "none" && (
								<Icon name={iconNames[item.icon] ?? "tabler:currency-pound"} class="h-8 w-8 text-brand-400" />
							)}
							{item.badge && (
								<span class="rounded-full bg-gray-800 px-3 py-1 text-xs text-gray-300">{item.badge}</span>
							)}
						</div>
						<h3 class="mt-4 text-lg font-semibold">{item.title}</h3>
						<p class="mt-2 text-3xl font-bold">
							{item.price}
							{item.priceSuffix && (
								<span class="text-sm font-normal text-gray-400"> {item.priceSuffix}</span>
							)}
						</p>
						{item.description && <p class="mt-3 text-sm text-gray-400">{item.description}</p>}
						{item.features && item.features.length > 0 && (
							<ul class="mt-4 flex flex-col gap-2 text-sm text-gray-300">
								{item.features.map((feature) => (
									<li class="flex items-center gap-2">
										<Icon name="tabler:check" class="h-4 w-4 shrink-0 text-brand-400" />
										{feature}
									</li>
								))}
							</ul>
						)}
						{item.ctaUrl && (
							<div class="mt-6">
								<a
									href={item.ctaUrl}
									target="_blank"
									rel="noreferrer"
									class="block rounded-md bg-brand-500 px-4 py-2 text-center font-semibold text-black transition-colors hover:bg-brand-400"
								>
									{item.ctaLabel || "Learn more"}
								</a>
							</div>
						)}
					</div>
				))}
			</div>
		</section>
	)
}
```

- [ ] **Step 2: Wire pricing data into index.astro**

In `src/pages/index.astro`, add `listPricing` to the `lib/data` import list (alongside `listFaq`), and add:

```astro
const pricing = await listPricing();
```

near the other `list*`/`get*` calls. Change:

```astro
	<Pricing />
```

to:

```astro
	<Pricing items={pricing} />
```

- [ ] **Step 3: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed. Manually: `pnpm dev`, confirm 3 pricing cards render, the "Pre-Order Access" card is visually highlighted, and its "Pre-order on Patreon" button links out while the other two show only a badge (no dead-link button).

- [ ] **Step 4: Commit**

```bash
git add src/components/Pricing.astro src/pages/index.astro
git commit -m "Rebuild Pricing as 3 Tina-managed cards with icons and a featured tier"
```

---

## Task 13: Animated FAQ accordion

**Files:**
- Modify: `src/components/FAQ.astro`

**Interfaces:**
- Consumes: `CmsFaqItem[]` (unchanged shape), `Icon` from `astro-icon/components`.

- [ ] **Step 1: Rewrite FAQ.astro**

Replace the full contents of `src/components/FAQ.astro`:

```astro
---
import { Icon } from "astro-icon/components";
import type { CmsFaqItem } from "../lib/data";

interface Props {
	items: CmsFaqItem[];
}

const { items } = Astro.props;
---

{
	items.length > 0 && (
		<section id="faq" class="mx-auto max-w-3xl px-6 py-16">
			<h2 class="mb-8 text-center text-2xl font-bold" data-reveal>
				Frequently Asked Questions
			</h2>
			<div class="flex flex-col gap-3" data-faq-group>
				{items.map((item) => (
					<div class="rounded-lg border border-gray-700" data-reveal>
						<button
							type="button"
							class="flex w-full items-center justify-between gap-4 p-4 text-left font-semibold"
							aria-expanded="false"
							data-faq-trigger
						>
							{item.question}
							<Icon name="tabler:chevron-down" class="h-5 w-5 shrink-0 transition-transform" data-faq-icon />
						</button>
						<div class="grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 ease-out" data-faq-panel>
							<div class="overflow-hidden">
								<p class="px-4 pb-4 text-sm text-gray-400">{item.answer}</p>
							</div>
						</div>
					</div>
				))}
			</div>
		</section>
	)
}

<script>
	function initFaqAccordion() {
		const groups = document.querySelectorAll<HTMLElement>("[data-faq-group]");
		for (const group of groups) {
			const triggers = group.querySelectorAll<HTMLButtonElement>("[data-faq-trigger]");
			for (const trigger of triggers) {
				trigger.addEventListener("click", () => {
					const isOpen = trigger.getAttribute("aria-expanded") === "true";
					for (const other of triggers) {
						other.setAttribute("aria-expanded", "false");
						other.nextElementSibling?.classList.remove("grid-rows-[1fr]");
						other.nextElementSibling?.classList.add("grid-rows-[0fr]");
						other.querySelector("[data-faq-icon]")?.classList.remove("rotate-180");
					}
					if (!isOpen) {
						trigger.setAttribute("aria-expanded", "true");
						trigger.nextElementSibling?.classList.remove("grid-rows-[0fr]");
						trigger.nextElementSibling?.classList.add("grid-rows-[1fr]");
						trigger.querySelector("[data-faq-icon]")?.classList.add("rotate-180");
					}
				});
			}
		}
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", initFaqAccordion);
	} else {
		initFaqAccordion();
	}
</script>
```

- [ ] **Step 2: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed. Manually: `pnpm dev`, click a FAQ question — it expands with a smooth height animation and rotating chevron; opening another closes the previously open one.

- [ ] **Step 3: Commit**

```bash
git add src/components/FAQ.astro
git commit -m "Replace static FAQ details/summary with an animated single-open accordion"
```

---

## Task 14: Footer (replaces standalone SocialLinks section)

**Files:**
- Create: `src/components/Footer.astro`
- Modify: `src/pages/index.astro`
- Delete: `src/components/SocialLinks.astro`

**Interfaces:**
- Consumes: `CmsSocialLink[]` (unchanged shape, same data `SocialLinks.astro` used), `Icon` from `astro-icon/components`.

- [ ] **Step 1: Create Footer.astro**

Create `src/components/Footer.astro`:

```astro
---
import { Icon } from "astro-icon/components";
import type { CmsSocialLink } from "../lib/data";

interface Props {
	links: CmsSocialLink[];
}

const { links } = Astro.props;

const iconNames: Record<string, string> = {
	twitter: "tabler:brand-x",
	discord: "tabler:brand-discord",
	youtube: "tabler:brand-youtube",
	tiktok: "tabler:brand-tiktok",
	steam: "tabler:brand-steam",
	instagram: "tabler:brand-instagram",
	other: "tabler:link",
};

const navLinks = [
	{ label: "Features", href: "#features" },
	{ label: "Gallery", href: "#gallery" },
	{ label: "Roadmap", href: "#roadmap" },
	{ label: "Videos", href: "#videos" },
	{ label: "Pricing", href: "#pricing" },
	{ label: "FAQ", href: "#faq" },
];

const year = new Date().getFullYear();
---

<footer class="border-t border-gray-800">
	<div class="mx-auto grid max-w-5xl gap-10 px-6 py-16 sm:grid-cols-3">
		<div>
			<p class="text-lg font-bold">Football Rewritten</p>
			<p class="mt-2 text-sm text-gray-400">
				A football management game rebuilt from the ground up.
			</p>
		</div>
		<div>
			<p class="text-sm font-semibold uppercase tracking-wide text-gray-500">
				Navigate
			</p>
			<ul class="mt-4 flex flex-col gap-2">
				{navLinks.map((link) => (
					<li>
						<a href={link.href} class="text-sm text-gray-400 transition-colors hover:text-brand-400">
							{link.label}
						</a>
					</li>
				))}
			</ul>
		</div>
		<div>
			<p class="text-sm font-semibold uppercase tracking-wide text-gray-500">
				Connect
			</p>
			<div class="mt-4 flex gap-3">
				{links.map((link) => (
					<a
						href={link.url}
						target="_blank"
						rel="noreferrer"
						class="rounded-full border border-gray-700 p-2 transition-colors hover:border-brand-400 hover:text-brand-400"
						aria-label={link.platform}
					>
						<Icon name={iconNames[link.platform] ?? "tabler:link"} class="h-5 w-5" />
					</a>
				))}
			</div>
		</div>
	</div>
	<div class="border-t border-gray-800 px-6 py-6 text-center text-xs text-gray-500">
		© {year} Football Rewritten
	</div>
</footer>
```

- [ ] **Step 2: Swap SocialLinks for Footer in index.astro**

In `src/pages/index.astro`, change the import:

```astro
import SocialLinks from "../components/SocialLinks.astro";
```

to:

```astro
import Footer from "../components/Footer.astro";
```

and change:

```astro
	<SocialLinks links={socialLinks} />
```

to:

```astro
	<Footer links={socialLinks} />
```

(Keep `Footer` as the last element inside `<Layout>`.)

- [ ] **Step 3: Delete SocialLinks.astro**

```bash
git rm src/components/SocialLinks.astro
```

- [ ] **Step 4: Verify**

```bash
pnpm astro check
pnpm build:local
```
Expected: both succeed. Manually: `pnpm dev`, confirm a 3-column footer at the bottom of the page (logo/tagline, nav anchors that scroll to their sections, Discord/Twitter icons) with a copyright line beneath it, and that the old standalone icon-only socials section is gone.

- [ ] **Step 5: Commit**

```bash
git add src/components/Footer.astro src/pages/index.astro
git commit -m "Add 3-column Footer with nav and socials, remove standalone SocialLinks section"
```

---

## Final check

- [ ] **Full pipeline verification**

```bash
pnpm write
pnpm astro check
pnpm build:local
```
Expected: all three succeed with no errors or lint warnings.

- [ ] **Manual walkthrough**

Run `pnpm dev` and click through the full page top to bottom: Hero (two CTAs with icons), Gallery (lightbox open/close/arrow-nav), Features (status icons, hover), both YouTube reels (scroll + arrow buttons, no auto-advance), Pricing (3 cards, featured tier highlighted), FAQ (smooth accordion), Footer (3 columns + copyright). Check mobile width (~375px) for stacking/overflow issues.
