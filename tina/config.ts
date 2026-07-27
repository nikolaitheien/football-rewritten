import { defineConfig } from "tinacms";
import { AboutCollection } from "./collections/about";
import { FaqCollection } from "./collections/faq";
import { FeaturesCollection } from "./collections/features";
import { GalleryCollection } from "./collections/gallery";
import { HeroCollection } from "./collections/hero";
import { PricingCollection } from "./collections/pricing";
import { RoadmapCollection } from "./collections/roadmap";
import { SocialLinksCollection } from "./collections/social-links";
import { SupportCollection } from "./collections/support";
import { TrailerCollection } from "./collections/trailer";
import { YoutubeCollection } from "./collections/youtube";

const branch =
  process.env.GITHUB_BRANCH ||
  process.env.VERCEL_GIT_COMMIT_REF ||
  process.env.WORKERS_CI_BRANCH || // Cloudflare Workers Builds
  process.env.CF_PAGES_BRANCH || // Cloudflare Pages
  process.env.HEAD || // Netlify
  "main";

export default defineConfig({
  branch,
  clientId: process.env.PUBLIC_TINA_CLIENT_ID,
  token: process.env.TINA_TOKEN,
  build: {
    outputFolder: "admin",
    publicFolder: "public",
  },
  media: {
    tina: {
      mediaRoot: "uploads",
      publicFolder: "public",
    },
  },
  schema: {
    collections: [
      HeroCollection,
      TrailerCollection,
      AboutCollection,
      FeaturesCollection,
      GalleryCollection,
      RoadmapCollection,
      YoutubeCollection,
      PricingCollection,
      SupportCollection,
      FaqCollection,
      SocialLinksCollection,
    ],
  },
});
