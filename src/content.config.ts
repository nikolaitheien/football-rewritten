/**
 * Content is sourced from TinaCMS's generated GraphQL client (see
 * `src/lib/data.ts`), not Astro's content layer. These collections exist
 * only so Astro doesn't warn about un-configured JSON folders under
 * `src/content`.
 */
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";

const hero = defineCollection({
  loader: glob({ pattern: "**/*.json", base: "src/content/hero" }),
});
const roadmap = defineCollection({
  loader: glob({ pattern: "**/*.json", base: "src/content/roadmap" }),
});
const socialLinks = defineCollection({
  loader: glob({ pattern: "**/*.json", base: "src/content/social-links" }),
});
const youtube = defineCollection({
  loader: glob({ pattern: "**/*.json", base: "src/content/youtube" }),
});

export const collections = { hero, roadmap, socialLinks, youtube };
