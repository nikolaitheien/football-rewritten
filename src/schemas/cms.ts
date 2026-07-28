import type { z } from "astro/zod";
import {
  boolean,
  datetime,
  defineCollection,
  defineSchema,
  enumField,
  image,
  objectList,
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
 * page. `support`, `socialLinks`, and `roadmap` are the exceptions: they're
 * site-wide settings/data rather than a single on-page section (support's
 * fields surface inside Hero + FAQ, socialLinks feeds the Footer, and roadmap
 * is modeled but deliberately unmounted from the page for now) — grouped at
 * the end rather than interleaved with the sections they partially touch.
 */
export const cmsSchema = defineSchema({
  hero: defineCollection({
    mode: "singleton",
    fields: {
      heading: text({ label: "Heading", required: true, maxLength: 120 }),
      subheading: textarea({ label: "Subheading", maxLength: 300 }),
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
      stats: objectList(
        {
          value: text({ label: "Value", maxLength: 40 }),
          label: text({ label: "Label", maxLength: 80 }),
        },
        { label: "Stats", maxItems: 12 },
      ),
      photo: image({ label: "Photo" }),
    },
  }),

  gallery: defineCollection({
    mode: "list",
    itemLabelField: "caption",
    fields: {
      image: image({ label: "Image" }),
      alt: text({ label: "Alt Text", required: true, maxLength: 200 }),
      caption: text({ label: "Caption", maxLength: 200 }),
    },
  }),

  features: defineCollection({
    mode: "list",
    itemLabelField: "title",
    fields: {
      title: text({ label: "Title", required: true, maxLength: 120 }),
      description: textarea({ label: "Description", maxLength: 1_000 }),
      status: enumField(["available", "in-development", "planned"] as const, {
        label: "Status",
        default: "planned",
      }),
    },
  }),

  youtube: defineCollection({
    mode: "singleton",
    fields: {
      primaryHeading: text({
        label: "Primary Heading",
        maxLength: 120,
        default: "Latest Videos",
      }),
      primaryChannelName: text({
        label: "Primary Channel Name",
        maxLength: 120,
      }),
      primaryChannelAvatar: image({ label: "Primary Channel Avatar" }),
      primaryChannelId: text({
        label: "Primary Channel ID",
        required: true,
        maxLength: 60,
      }),
      primaryChannelUrl: text({
        label: "Primary Channel URL",
        maxLength: 2048,
      }),
      primaryPlaylistId: text({ label: "Primary Playlist ID", maxLength: 60 }),
      primaryPlaylistUrl: text({
        label: "Primary Playlist URL",
        maxLength: 2048,
      }),
      secondaryHeading: text({ label: "Secondary Heading", maxLength: 120 }),
      secondaryChannelName: text({
        label: "Secondary Channel Name",
        maxLength: 120,
      }),
      secondaryChannelAvatar: image({ label: "Secondary Channel Avatar" }),
      secondaryChannelId: text({
        label: "Secondary Channel ID",
        required: true,
        maxLength: 60,
      }),
      secondaryChannelUrl: text({
        label: "Secondary Channel URL",
        maxLength: 2048,
      }),
      secondaryPlaylistId: text({
        label: "Secondary Playlist ID",
        maxLength: 60,
      }),
      secondaryPlaylistUrl: text({
        label: "Secondary Playlist URL",
        maxLength: 2048,
      }),
    },
  }),

  pricing: defineCollection({
    mode: "list",
    itemLabelField: "title",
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
    fields: {
      question: text({ label: "Question", required: true, maxLength: 200 }),
      answer: textarea({ label: "Answer", required: true, maxLength: 2_000 }),
    },
  }),

  support: defineCollection({
    mode: "singleton",
    group: "settings",
    fields: {
      heading: text({ label: "Heading", maxLength: 120 }),
      description: textarea({ label: "Description", maxLength: 2_000 }),
      patreonUrl: text({
        label: "Patreon URL",
        required: true,
        maxLength: 2048,
      }),
      discordNote: text({ label: "Discord Note", maxLength: 300 }),
    },
  }),

  socialLinks: defineCollection({
    mode: "list",
    itemLabelField: "platform",
    group: "settings",
    fields: {
      platform: enumField(
        [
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

  roadmap: defineCollection({
    mode: "list",
    itemLabelField: "title",
    group: "settings",
    fields: {
      title: text({ label: "Milestone Title", required: true, maxLength: 120 }),
      description: textarea({ label: "Description", maxLength: 1_000 }),
      status: enumField(["planned", "in-progress", "done"] as const, {
        label: "Status",
        default: "planned",
      }),
      date: datetime({ label: "Target Date" }),
    },
  }),
});

export type CmsSiteContent = z.infer<typeof cmsSchema.zod>;
