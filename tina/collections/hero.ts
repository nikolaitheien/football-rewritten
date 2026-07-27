import type { Collection } from "tinacms";

export const HeroCollection: Collection = {
  name: "hero",
  label: "Hero Section",
  path: "src/content/hero",
  format: "json",
  ui: {
    global: true,
    allowedActions: { create: false, delete: false },
  },
  fields: [
    { type: "string", name: "heading", label: "Heading", required: true },
    {
      type: "string",
      name: "subheading",
      label: "Subheading",
      ui: { component: "textarea" },
    },
    { type: "string", name: "ctaLabel", label: "Steam Wishlist Label" },
    {
      type: "string",
      name: "ctaUrl",
      label: "Steam Wishlist URL",
      description:
        "Leave blank to link to '#' as a placeholder until the Steam page exists.",
    },
    { type: "image", name: "heroImage", label: "Hero Image" },
  ],
};
