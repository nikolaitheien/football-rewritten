import type { Collection } from "tinacms";

export const PricingCollection: Collection = {
  name: "pricing",
  label: "Pricing Tiers",
  path: "src/content/pricing",
  format: "json",
  fields: [
    { type: "string", name: "title", label: "Title", required: true },
    { type: "string", name: "price", label: "Price", required: true },
    {
      type: "string",
      name: "priceSuffix",
      label: "Price Suffix",
      description: 'e.g. "/mo" or "one-time"',
    },
    {
      type: "string",
      name: "description",
      label: "Description",
      ui: { component: "textarea" },
    },
    {
      type: "string",
      name: "features",
      label: "Features",
      list: true,
    },
    {
      type: "string",
      name: "badge",
      label: "Badge",
      description: 'e.g. "Available Now" or "Coming with Early Access"',
    },
    {
      type: "boolean",
      name: "featured",
      label: "Featured",
      description: "Highlight this card visually.",
    },
    {
      type: "string",
      name: "icon",
      label: "Icon",
      options: ["patreon", "steam", "none"],
    },
    { type: "string", name: "ctaLabel", label: "CTA Label" },
    {
      type: "string",
      name: "ctaUrl",
      label: "CTA URL",
      description: "Leave blank to show only the badge, with no button.",
    },
    {
      type: "number",
      name: "order",
      label: "Order",
      description: "Lower numbers appear first.",
    },
  ],
};
