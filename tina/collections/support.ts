import type { Collection } from "tinacms";

export const SupportCollection: Collection = {
  name: "support",
  label: "Support / Patreon",
  path: "src/content/support",
  format: "json",
  ui: {
    global: true,
    allowedActions: { create: false, delete: false },
  },
  fields: [
    { type: "string", name: "heading", label: "Heading" },
    {
      type: "string",
      name: "description",
      label: "Description",
      ui: { component: "textarea" },
    },
    {
      type: "string",
      name: "patreonUrl",
      label: "Patreon URL",
      required: true,
    },
    {
      type: "string",
      name: "discordNote",
      label: "Discord Note",
      description:
        'e.g. "Discord access is included with Patreon membership." (Discord is invite-only — no widget/preview, just this note.)',
    },
  ],
};
