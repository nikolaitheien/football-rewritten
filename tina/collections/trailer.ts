import type { Collection } from "tinacms";

export const TrailerCollection: Collection = {
  name: "trailer",
  label: "Trailer Video",
  path: "src/content/trailer",
  format: "json",
  ui: {
    global: true,
    allowedActions: { create: false, delete: false },
  },
  fields: [
    { type: "string", name: "heading", label: "Heading" },
    {
      type: "string",
      name: "videoUrl",
      label: "Trailer Video URL",
      description:
        "Public R2 URL for the trailer video. Upload the pre-compressed file (H.264 MP4, no audio track, ~3-5 Mbps, CRF ~23) to the R2 bucket first, then paste its public URL here. Leave blank to hide this section entirely until a trailer is ready.",
    },
    { type: "image", name: "posterImage", label: "Poster Image" },
    { type: "string", name: "caption", label: "Caption" },
  ],
};
