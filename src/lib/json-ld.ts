import { site } from "astro:config/server";
import { getPublicMediaUrl } from "../modules/nikocms/media";
import type {
  CmsFaqItem,
  CmsGalleryItem,
  CmsSocials,
  CmsTrailer,
} from "./site-content";

// Falls back to the real workers.dev URL only if astro.config.mjs's `site`
// were ever left unset — `site` is always configured in this project, so
// this is a safety net, not the source of truth.
//
// Named import, not `import manifest from "astro:config/server"` — that
// virtual module has never had a default export (see its `export { base,
// ..., site, ... }` in astro/dist/manifest/virtual-module.js). The default
// import only "worked" under `astro dev`'s lenient ESM interop; `pnpm build`
// (real ESM, rolldown) throws MISSING_EXPORT on it.
export const SITE_URL =
  site ?? "https://football-rewritten.nikolaitheien.workers.dev";

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const PERSON_ID = `${SITE_URL}/#person-geografifa`;
const VIDEOGAME_ID = `${SITE_URL}/#videogame`;
const TRAILER_ID = `${SITE_URL}/#trailer`;

export function absoluteMediaUrl(key: string) {
  return key.startsWith("http") ? key : `${SITE_URL}${getPublicMediaUrl(key)}`;
}

export function buildOrganizationNode(socials: CmsSocials) {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: "Football Rewritten",
    url: SITE_URL,
    founder: { "@id": PERSON_ID },
    sameAs: [
      socials.steamUrl,
      socials.patreonUrl,
      socials.discordUrl,
      socials.youtubeUrl,
      socials.instagramUrl,
      socials.twitterUrl,
    ].filter(Boolean),
  };
}

export function buildWebSiteNode() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: "Football Rewritten",
    url: SITE_URL,
    publisher: { "@id": ORGANIZATION_ID },
  };
}

export function buildFaqPageNode(items: CmsFaqItem[]) {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function buildPersonNode() {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: "Geografifa",
    jobTitle: "Content Creator",
    description:
      "Football content creator building Football Rewritten, a football management game.",
    url: "https://www.youtube.com/@Geografifa",
    sameAs: [
      "https://www.youtube.com/@Geografifa",
      "https://www.patreon.com/geografifa",
      "https://www.x.com/geografifa",
    ],
  };
}

export function buildImageObjectNode(item: CmsGalleryItem) {
  return {
    "@type": "ImageObject",
    contentUrl: absoluteMediaUrl(item.image ?? ""),
    caption: item.caption || item.alt,
  };
}

export function buildVideoGameNode(
  gallery: CmsGalleryItem[],
  heroImage?: string | null,
) {
  const screenshots = gallery
    .filter((item): item is CmsGalleryItem & { image: string } =>
      Boolean(item.image),
    )
    .map((item) => buildImageObjectNode(item));

  return {
    "@type": "VideoGame",
    "@id": VIDEOGAME_ID,
    name: "Football Rewritten",
    description: "A football management game rebuilt from the ground up.",
    genre: ["Sports", "Simulation"],
    url: SITE_URL,
    publisher: { "@id": ORGANIZATION_ID },
    creator: { "@id": PERSON_ID },
    ...(heroImage ? { image: absoluteMediaUrl(heroImage) } : {}),
    ...(screenshots.length > 0 ? { screenshot: screenshots } : {}),
  };
}

export function buildVideoObjectNode(trailer: CmsTrailer) {
  if (!trailer?.videoUrl) return null;

  return {
    "@type": "VideoObject",
    "@id": TRAILER_ID,
    name: trailer.heading || "Football Rewritten Trailer",
    description: "Trailer for Football Rewritten.",
    contentUrl: absoluteMediaUrl(trailer.videoUrl),
    ...(trailer.posterImage
      ? { thumbnailUrl: absoluteMediaUrl(trailer.posterImage) }
      : {}),
  };
}
