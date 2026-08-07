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
  url,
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
 * page. `socials`/`footer` are the exception: site-wide settings (social/
 * store links, footer tagline) rather than a single on-page section —
 * grouped at the end rather than interleaved with the sections they
 * partially touch.
 */
export const cmsSchema = defineSchema({
  hero: defineCollection({
    mode: "singleton",
    fields: {
      heading: text({ label: "Heading", required: true, maxLength: 120 }),
      subheading: textarea({ label: "Subheading", maxLength: 320 }),
      heroImage: image({ label: "Hero Image" }),
    },
  }),

  trailer: defineCollection({
    mode: "singleton",
    fields: {
      heading: text({ label: "Heading", maxLength: 120 }),
      videoUrl: image({ label: "Trailer Video", kind: "video" }),
      posterImage: image({ label: "Poster Image" }),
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

  banner: defineCollection({
    mode: "singleton",
    fields: {
      heading: text({ label: "Heading", maxLength: 160 }),
      image: image({ label: "Background Image" }),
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
      highlights: repeater(text({ maxLength: 100 }), {
        label: "Highlights",
        maxItems: 5,
      }),
      image: image({ label: "Image" }),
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

  youtube: defineCollection({
    mode: "singleton",
    fields: {
      heading: text({
        label: "Heading",
        maxLength: 120,
        default: "Devlogs & Updates",
      }),
      channelId: text({
        label: "Channel ID",
        required: true,
        maxLength: 60,
      }),
      channelUrl: url({ label: "Channel URL", maxLength: 2048 }),
      playlistId: text({ label: "Playlist ID", maxLength: 60 }),
      playlistUrl: url({ label: "Playlist URL", maxLength: 2048 }),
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
    image: image({ label: "Background Image" }),
    fields: {
      title: text({ label: "Title", required: true, maxLength: 120 }),
      price: text({ label: "Price", required: true, maxLength: 40 }),
      priceSuffix: text({ label: "Price Suffix", maxLength: 40 }),
      description: textarea({ label: "Description", maxLength: 1_000 }),
      features: repeater(text({ maxLength: 200 }), {
        label: "Features",
        maxItems: 20,
      }),
      featured: boolean({ label: "Featured" }),
      icon: enumField(["patreon", "steam", "none"] as const, {
        label: "Icon",
        default: "none",
      }),
      ctaLabel: text({ label: "CTA Label", maxLength: 60 }),
      ctaUrl: url({ label: "CTA URL", maxLength: 2048 }),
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

  bottomCta: defineCollection({
    mode: "singleton",
    fields: {
      heading: text({
        label: "Heading",
        maxLength: 120,
        default: "Wishlist it now",
      }),
      text: textarea({
        label: "Text",
        maxLength: 300,
        default:
          "Wishlisting on Steam is the single most useful thing you can do for a solo developer.",
      }),
      image: image({ label: "Background Image" }),
    },
  }),

  socials: defineCollection({
    mode: "singleton",
    group: "general",
    fields: {
      steamUrl: url({ label: "Steam URL", maxLength: 2048 }),
      patreonUrl: url({ label: "Patreon URL", maxLength: 2048 }),
      discordUrl: url({ label: "Discord URL", maxLength: 2048 }),
      youtubeUrl: url({ label: "YouTube URL", maxLength: 2048 }),
      instagramUrl: url({ label: "Instagram URL", maxLength: 2048 }),
      twitterUrl: url({ label: "Twitter URL", maxLength: 2048 }),
    },
  }),

  footer: defineCollection({
    mode: "singleton",
    group: "general",
    fields: {
      tagline: textarea({
        label: "Tagline",
        maxLength: 300,
        default: "A football management game rebuilt from the ground up.",
      }),
      copyrightName: text({
        label: "Copyright Name",
        maxLength: 120,
        default: "Football Rewritten",
      }),
    },
  }),
});

export type CmsSiteContent = z.infer<typeof cmsSchema.zod>;
