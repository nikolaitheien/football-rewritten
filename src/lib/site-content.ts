import { loadContent } from "../modules/nikocms/content";
import { type CmsSiteContent, cmsSchema } from "../schemas/cms";

export async function getSiteContent(
  db: D1Database,
  options: { preview?: boolean } = {},
): Promise<CmsSiteContent> {
  return loadContent(
    db,
    cmsSchema.zod,
    options.preview ? "draft" : "published",
  );
}

export type { CmsSiteContent };
export type CmsHero = CmsSiteContent["hero"];
export type CmsTrailer = CmsSiteContent["trailer"];
export type CmsAbout = CmsSiteContent["about"];
export type CmsBanner = CmsSiteContent["banner"];
export type CmsYoutubeChannels = CmsSiteContent["youtube"];
export type CmsFeatureItem = CmsSiteContent["features"]["items"][number];
export type CmsGalleryItem = CmsSiteContent["gallery"]["items"][number];
export type CmsPricingItem = CmsSiteContent["pricing"]["items"][number];
export type CmsFaqItem = CmsSiteContent["faq"]["items"][number];
export type CmsBottomCta = CmsSiteContent["bottomCta"];
export type CmsSocials = CmsSiteContent["socials"];
export type CmsFooter = CmsSiteContent["footer"];
