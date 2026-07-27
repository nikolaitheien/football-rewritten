import type { Collection } from "tinacms";

export const FeaturesCollection: Collection = {
  name: "features",
  label: "Features",
  path: "src/content/features",
  format: "json",
  fields: [
    { type: "string", name: "title", label: "Title", required: true },
    {
      type: "string",
      name: "description",
      label: "Description",
      ui: { component: "textarea" },
    },
    {
      type: "string",
      name: "status",
      label: "Status",
      options: ["available", "in-development", "planned"],
    },
    {
      type: "number",
      name: "order",
      label: "Order",
      description: "Lower numbers appear first within their status group.",
    },
  ],
};
