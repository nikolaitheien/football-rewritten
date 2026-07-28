/**
 * JSON-LD node builders for the site's schema.org structured data.
 *
 * All nodes share one @graph (assembled in src/pages/index.astro and rendered
 * by Layout.astro as a single <script type="application/ld+json"> in <head>)
 * rather than each component emitting its own script tag.
 */
import { getPublicMediaUrl } from "../modules/nikocms/media";
import type {
  CmsFaqItem,
  CmsGalleryItem,
  CmsSocialLink,
  CmsTrailer,
} from "./site-content";

// Placeholder — swap for the real production domain once it's finalized.
export const SITE_URL = "https://footballrewritten.example";

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const PERSON_ID = `${SITE_URL}/#person-geografifa`;
const VIDEOGAME_ID = `${SITE_URL}/#videogame`;
const TRAILER_ID = `${SITE_URL}/#trailer`;

// Image/video fields store a raw R2 object key, not a URL — resolve it to a
// same-origin /media/<key> path (getPublicMediaUrl) before making it absolute.
function absoluteMediaUrl(key: string) {
  return key.startsWith("http") ? key : `${SITE_URL}${getPublicMediaUrl(key)}`;
}

export function buildOrganizationNode(socialLinks: CmsSocialLink[]) {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: "Football Rewritten",
    url: SITE_URL,
    founder: { "@id": PERSON_ID },
    sameAs: socialLinks.map((link) => link.url).filter(Boolean),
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
    description: trailer.caption || "Trailer for Football Rewritten.",
    contentUrl: absoluteMediaUrl(trailer.videoUrl),
    ...(trailer.posterImage
      ? { thumbnailUrl: absoluteMediaUrl(trailer.posterImage) }
      : {}),
  };
}
