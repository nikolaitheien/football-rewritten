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
export type CmsYoutubeChannels = CmsSiteContent["youtube"];
export type CmsFeatureItem = CmsSiteContent["features"]["items"][number];
export type CmsGalleryItem = CmsSiteContent["gallery"]["items"][number];
export type CmsPricingItem = CmsSiteContent["pricing"]["items"][number];
export type CmsFaqItem = CmsSiteContent["faq"]["items"][number];
export type CmsSocials = CmsSiteContent["socials"];
export type CmsFooter = CmsSiteContent["footer"];
