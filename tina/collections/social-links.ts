import type { Collection } from "tinacms";

export const SocialLinksCollection: Collection = {
  name: "socialLinks",
  label: "Social Links",
  path: "src/content/social-links",
  format: "json",
  fields: [
    {
      type: "string",
      name: "platform",
      label: "Platform",
      options: [
        "twitter",
        "discord",
        "youtube",
        "tiktok",
        "steam",
        "instagram",
        "other",
      ],
      required: true,
    },
    { type: "string", name: "url", label: "URL", required: true },
  ],
};
