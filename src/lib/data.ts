/**
 * Per-collection data loaders. Content is edited via TinaCMS's /admin (git-based,
 * no live preview) and read here through Tina's generated GraphQL client.
 */
import client from "../../tina/__generated__/client";

export const getHero = () =>
  client.queries.hero({ relativePath: "index.json" });

export const getTrailer = () =>
  client.queries.trailer({ relativePath: "index.json" });

export const getAbout = () =>
  client.queries.about({ relativePath: "index.json" });

export const getSupport = () =>
  client.queries.support({ relativePath: "index.json" });

export const getYoutubeChannels = () =>
  client.queries.youtube({ relativePath: "index.json" });

export async function listRoadmap() {
  const result = await client.queries.roadmapConnection();
  return (result.data.roadmapConnection.edges ?? [])
    .flatMap((edge) => (edge?.node ? [edge.node] : []))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function listSocialLinks() {
  const result = await client.queries.socialLinksConnection();
  return (result.data.socialLinksConnection.edges ?? []).flatMap((edge) =>
    edge?.node ? [edge.node] : [],
  );
}

export async function listGallery() {
  const result = await client.queries.galleryConnection();
  return (result.data.galleryConnection.edges ?? [])
    .flatMap((edge) => (edge?.node ? [edge.node] : []))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function listFeatures() {
  const result = await client.queries.featuresConnection();
  return (result.data.featuresConnection.edges ?? [])
    .flatMap((edge) => (edge?.node ? [edge.node] : []))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function listFaq() {
  const result = await client.queries.faqConnection();
  return (result.data.faqConnection.edges ?? [])
    .flatMap((edge) => (edge?.node ? [edge.node] : []))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function listPricing() {
  const result = await client.queries.pricingConnection();
  return (result.data.pricingConnection.edges ?? [])
    .flatMap((edge) => (edge?.node ? [edge.node] : []))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export type CmsHero = Awaited<ReturnType<typeof getHero>>["data"]["hero"];
export type CmsTrailer = Awaited<
  ReturnType<typeof getTrailer>
>["data"]["trailer"];
export type CmsAbout = Awaited<ReturnType<typeof getAbout>>["data"]["about"];
export type CmsSupport = Awaited<
  ReturnType<typeof getSupport>
>["data"]["support"];
export type CmsYoutubeChannels = Awaited<
  ReturnType<typeof getYoutubeChannels>
>["data"]["youtube"];
export type CmsRoadmapItem = Awaited<ReturnType<typeof listRoadmap>>[number];
export type CmsSocialLink = Awaited<ReturnType<typeof listSocialLinks>>[number];
export type CmsGalleryItem = Awaited<ReturnType<typeof listGallery>>[number];
export type CmsFeatureItem = Awaited<ReturnType<typeof listFeatures>>[number];
export type CmsFaqItem = Awaited<ReturnType<typeof listFaq>>[number];
export type CmsPricingItem = Awaited<ReturnType<typeof listPricing>>[number];
