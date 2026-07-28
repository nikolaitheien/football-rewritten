import type { z } from "astro/zod";
import {
  boolean,
  defineCollection,
  defineSchema,
  enumField,
  image,
  repeater,
  text,
  textarea,
} from "../modules/nikocms/content/models";

/**
 * This project's concrete content schema — the equivalent of Tina's
 * `tina/collections/*.ts`, but feeding nikocms's generic field registry
 * instead of a bespoke admin UI. Field names/shapes match the migrated
 * TinaCMS collections exactly so the seed script can port existing data
 * 1:1. nikocms itself never references these collection names.
 */

/**
 * Collection order here drives the admin sidebar's accordion order (see
 * nikocms's AdminSidebar, which iterates schema.collections as-is) — kept in
 * the same top-to-bottom order as the sections actually render on the page
 * (src/pages/index.astro) so the sidebar reads as a table of contents for the
 * page. `socialLinks` is the exception: it's site-wide settings/data rather
 * than a single on-page section (it feeds both the Footer and Hero's
 * Patreon button) — grouped at the end rather than interleaved with the
 * sections it partially touches.
 */
export const cmsSchema = defineSchema({
  hero: defineCollection({
    mode: "singleton",
    fields: {
      heading: text({ label: "Heading", required: true, maxLength: 120 }),
      subheading: textarea({ label: "Subheading", maxLength: 300 }),
      tagline: textarea({ label: "Tagline (extra supporting line)", maxLength: 200 }),
      ctaLabel: text({
        label: "CTA Label",
        maxLength: 60,
        default: "Wishlist on Steam",
      }),
      ctaUrl: text({ label: "CTA URL", maxLength: 2048 }),
      heroImage: image({ label: "Hero Image" }),
    },
  }),

  trailer: defineCollection({
    mode: "singleton",
    fields: {
      heading: text({ label: "Heading", maxLength: 120 }),
      videoUrl: image({ label: "Trailer Video", kind: "video" }),
      posterImage: image({ label: "Poster Image" }),
      caption: text({ label: "Caption", maxLength: 200 }),
    },
  }),

  about: defineCollection({
    mode: "singleton",
    fields: {
      heading: text({ label: "Heading", maxLength: 120 }),
      bio: textarea({ label: "Bio", maxLength: 5_000 }),
      photo: image({ label: "Photo" }),
    },
  }),

  gallery: defineCollection({
    mode: "list",
    itemLabelField: "caption",
    heading: text({
      label: "Section Heading",
      maxLength: 120,
      default: "Screenshots & Media",
    }),
    fields: {
      image: image({ label: "Image" }),
      alt: text({ label: "Alt Text", required: true, maxLength: 200 }),
      caption: text({ label: "Caption", maxLength: 200 }),
    },
  }),

  features: defineCollection({
    mode: "list",
    itemLabelField: "title",
    heading: text({
      label: "Section Heading",
      maxLength: 120,
      default: "What's In The Game",
    }),
    fields: {
      title: text({ label: "Title", required: true, maxLength: 120 }),
      description: textarea({ label: "Description", maxLength: 1_000 }),
      status: enumField(["available", "in-development", "planned"] as const, {
        label: "Status",
        default: "planned",
      }),
      highlights: repeater(text({ maxLength: 100 }), {
        label: "Highlights (flagship card only)",
        maxItems: 5,
      }),
      image: image({ label: "Image (flagship card only)" }),
    },
  }),

  youtube: defineCollection({
    mode: "singleton",
    fields: {
      heading: text({
        label: "Heading",
        maxLength: 120,
        default: "Devlogs & Updates",
      }),
      description: textarea({ label: "Description", maxLength: 300 }),
      channelId: text({
        label: "Channel ID",
        required: true,
        maxLength: 60,
      }),
      channelUrl: text({ label: "Channel URL", maxLength: 2048 }),
      playlistId: text({ label: "Playlist ID", maxLength: 60 }),
      playlistUrl: text({ label: "Playlist URL", maxLength: 2048 }),
    },
  }),

  pricing: defineCollection({
    mode: "list",
    itemLabelField: "title",
    heading: text({
      label: "Section Heading",
      maxLength: 120,
      default: "Support the Project",
    }),
    fields: {
      title: text({ label: "Title", required: true, maxLength: 120 }),
      price: text({ label: "Price", required: true, maxLength: 40 }),
      priceSuffix: text({ label: "Price Suffix", maxLength: 40 }),
      description: textarea({ label: "Description", maxLength: 1_000 }),
      features: repeater(text({ maxLength: 200 }), {
        label: "Features",
        maxItems: 20,
      }),
      badge: text({ label: "Badge", maxLength: 60 }),
      featured: boolean({ label: "Featured" }),
      icon: enumField(["patreon", "steam", "none"] as const, {
        label: "Icon",
        default: "none",
      }),
      ctaLabel: text({ label: "CTA Label", maxLength: 60 }),
      ctaUrl: text({ label: "CTA URL", maxLength: 2048 }),
    },
  }),

  faq: defineCollection({
    mode: "list",
    itemLabelField: "question",
    heading: text({
      label: "Section Heading",
      maxLength: 120,
      default: "Frequently Asked Questions",
    }),
    fields: {
      question: text({ label: "Question", required: true, maxLength: 200 }),
      answer: textarea({ label: "Answer", required: true, maxLength: 2_000 }),
    },
  }),

  socialLinks: defineCollection({
    mode: "list",
    itemLabelField: "platform",
    group: "settings",
    fields: {
      platform: enumField(
        [
          "patreon",
          "twitter",
          "discord",
          "youtube",
          "tiktok",
          "steam",
          "instagram",
          "other",
        ] as const,
        { label: "Platform", default: "other" },
      ),
      url: text({ label: "URL", required: true, maxLength: 2048 }),
    },
  }),
});

export type CmsSiteContent = z.infer<typeof cmsSchema.zod>;
