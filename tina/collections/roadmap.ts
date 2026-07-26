import type { Collection } from "tinacms";

export const RoadmapCollection: Collection = {
  name: "roadmap",
  label: "Roadmap",
  path: "src/content/roadmap",
  format: "json",
  fields: [
    { type: "string", name: "title", label: "Milestone Title", required: true },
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
      options: ["planned", "in-progress", "done"],
    },
    { type: "datetime", name: "date", label: "Target Date" },
    {
      type: "number",
      name: "order",
      label: "Order",
      description: "Lower numbers appear first.",
    },
  ],
};
