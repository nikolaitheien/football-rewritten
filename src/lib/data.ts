/**
 * Per-collection data loaders. Content is edited via TinaCMS's /admin (git-based,
 * no live preview) and read here through Tina's generated GraphQL client.
 */
import client from "../../tina/__generated__/client";

export const getHero = () =>
  client.queries.hero({ relativePath: "index.json" });

export const getYoutube = () =>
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

export type CmsHero = Awaited<ReturnType<typeof getHero>>["data"]["hero"];
export type CmsYoutube = Awaited<
  ReturnType<typeof getYoutube>
>["data"]["youtube"];
export type CmsRoadmapItem = Awaited<ReturnType<typeof listRoadmap>>[number];
export type CmsSocialLink = Awaited<ReturnType<typeof listSocialLinks>>[number];
