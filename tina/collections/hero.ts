import type { Collection } from "tinacms";

export const HeroCollection: Collection = {
  name: "hero",
  label: "Hero Section",
  path: "src/content/hero",
  format: "json",
  ui: {
    global: true,
    allowedActions: { create: false, delete: false },
    router: () => "/",
  },
  fields: [
    { type: "string", name: "heading", label: "Heading", required: true },
    {
      type: "string",
      name: "subheading",
      label: "Subheading",
      ui: { component: "textarea" },
    },
    { type: "string", name: "ctaLabel", label: "Call to Action Label" },
    { type: "string", name: "ctaUrl", label: "Call to Action URL" },
    { type: "image", name: "heroImage", label: "Hero Image" },
  ],
};
