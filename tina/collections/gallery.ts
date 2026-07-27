import type { Collection } from "tinacms";

export const GalleryCollection: Collection = {
  name: "gallery",
  label: "Screenshots",
  path: "src/content/gallery",
  format: "json",
  fields: [
    { type: "image", name: "image", label: "Image" },
    {
      type: "string",
      name: "alt",
      label: "Alt Text",
      required: true,
      description: "Accessibility description of the image.",
    },
    { type: "string", name: "caption", label: "Caption" },
    {
      type: "number",
      name: "order",
      label: "Order",
      description: "Lower numbers appear first.",
    },
  ],
};
