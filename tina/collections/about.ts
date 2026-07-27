import type { Collection } from "tinacms";

export const AboutCollection: Collection = {
  name: "about",
  label: "About / Creator",
  path: "src/content/about",
  format: "json",
  ui: {
    global: true,
    allowedActions: { create: false, delete: false },
  },
  fields: [
    { type: "string", name: "heading", label: "Heading" },
    {
      type: "string",
      name: "bio",
      label: "Bio",
      ui: { component: "textarea" },
    },
    {
      type: "string",
      name: "statValue",
      label: "Highlight Stat Value",
      description: 'e.g. "150K+"',
    },
    {
      type: "string",
      name: "statLabel",
      label: "Highlight Stat Label",
      description: 'e.g. "YouTube Subscribers"',
    },
    { type: "image", name: "photo", label: "Photo" },
  ],
};
