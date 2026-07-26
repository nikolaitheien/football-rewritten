import type { Collection } from "tinacms";

export const YoutubeCollection: Collection = {
  name: "youtube",
  label: "Featured YouTube Video",
  path: "src/content/youtube",
  format: "json",
  ui: {
    global: true,
    allowedActions: { create: false, delete: false },
    router: () => "/",
  },
  fields: [
    { type: "string", name: "videoId", label: "YouTube Video ID" },
    { type: "string", name: "caption", label: "Caption" },
  ],
};
