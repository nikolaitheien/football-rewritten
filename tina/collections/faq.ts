import type { Collection } from "tinacms";

export const FaqCollection: Collection = {
  name: "faq",
  label: "FAQ",
  path: "src/content/faq",
  format: "json",
  fields: [
    { type: "string", name: "question", label: "Question", required: true },
    {
      type: "string",
      name: "answer",
      label: "Answer",
      required: true,
      ui: { component: "textarea" },
    },
    {
      type: "number",
      name: "order",
      label: "Order",
      description: "Lower numbers appear first.",
    },
  ],
};
