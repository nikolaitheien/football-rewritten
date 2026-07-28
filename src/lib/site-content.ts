/**
 * Content is stored as a single JSON document in D1 (via nikocms's `content`
 * table — one row for "draft", one for "published"), validated against this
 * project's schema (`src/schemas/cms.ts`). Public requests read `published`;
 * an authenticated admin session reads `draft` instead — that branch alone
 * is the live-preview mechanism, no separate preview environment.
 */

import { loadContent } from "../modules/nikocms/content";
import { cmsSchema } from "../schemas/cms";

export async function getSiteContent(
  db: D1Database,
  options: { preview?: boolean } = {},
) {
  return loadContent(
    db,
    cmsSchema.zod,
    options.preview ? "draft" : "published",
  );
}

export type CmsSiteContent = Awaited<ReturnType<typeof getSiteContent>>;
export type CmsHero = CmsSiteContent["hero"];
export type CmsTrailer = CmsSiteContent["trailer"];
export type CmsAbout = CmsSiteContent["about"];
export type CmsSupport = CmsSiteContent["support"];
export type CmsYoutubeChannels = CmsSiteContent["youtube"];
export type CmsFeatureItem = CmsSiteContent["features"][number];
export type CmsGalleryItem = CmsSiteContent["gallery"][number];
export type CmsRoadmapItem = CmsSiteContent["roadmap"][number];
export type CmsPricingItem = CmsSiteContent["pricing"][number];
export type CmsFaqItem = CmsSiteContent["faq"][number];
export type CmsSocialLink = CmsSiteContent["socialLinks"][number];
