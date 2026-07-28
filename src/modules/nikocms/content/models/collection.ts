import { z } from "astro/zod";
import { type FieldDef, fieldsToShape } from "./fields";

export type CollectionMode = "singleton" | "list";

function buildItemShape<Fields extends Record<string, FieldDef>>(
  fields: Fields,
) {
  return z.object(fieldsToShape(fields)).strict();
}

export interface CollectionDef<
  Fields extends Record<string, FieldDef> = Record<string, FieldDef>,
  Mode extends CollectionMode = CollectionMode,
> {
  readonly mode: Mode;
  readonly fields: Fields;
  /** For list collections: which field's value to show as the item label in the admin accordion. */
  readonly itemLabelField?: keyof Fields & string;
  readonly zod: z.ZodType;
}

/**
 * Overloaded (rather than a hand-rolled mode-conditional return type) so
 * each call site's `zod` property keeps the exact type Zod itself infers —
 * reconstructing Zod v4's generic internals manually (ZodObject/ZodArray/
 * ZodDefault type params) previously collapsed every collection's inferred
 * shape down to `Record<string, unknown>`.
 */
export function defineCollection<
  Fields extends Record<string, FieldDef>,
>(options: {
  mode: "singleton";
  fields: Fields;
  itemLabelField?: keyof Fields & string;
}): {
  mode: "singleton";
  fields: Fields;
  itemLabelField?: keyof Fields & string;
  zod: ReturnType<typeof buildItemShape<Fields>>;
};
export function defineCollection<
  Fields extends Record<string, FieldDef>,
>(options: {
  mode: "list";
  fields: Fields;
  itemLabelField?: keyof Fields & string;
}): {
  mode: "list";
  fields: Fields;
  itemLabelField?: keyof Fields & string;
  zod: z.ZodDefault<z.ZodArray<ReturnType<typeof buildItemShape<Fields>>>>;
};
export function defineCollection<
  Fields extends Record<string, FieldDef>,
>(options: {
  mode: CollectionMode;
  fields: Fields;
  itemLabelField?: keyof Fields & string;
}): {
  mode: CollectionMode;
  fields: Fields;
  itemLabelField?: keyof Fields & string;
  zod:
    | ReturnType<typeof buildItemShape<Fields>>
    | z.ZodDefault<z.ZodArray<ReturnType<typeof buildItemShape<Fields>>>>;
} {
  const itemShape = buildItemShape(options.fields);
  const zod =
    options.mode === "singleton" ? itemShape : z.array(itemShape).default([]);

  return {
    mode: options.mode,
    fields: options.fields,
    itemLabelField: options.itemLabelField,
    zod,
  };
}

function collectionsToShape<Collections extends Record<string, CollectionDef>>(
  collections: Collections,
) {
  const shape = {} as { [K in keyof Collections]: Collections[K]["zod"] };
  for (const [key, collection] of Object.entries(collections)) {
    (shape as Record<string, z.ZodType>)[key] = collection.zod;
  }
  return shape;
}

export interface SchemaDef<
  Collections extends Record<string, CollectionDef> = Record<
    string,
    CollectionDef
  >,
> {
  readonly collections: Collections;
  readonly zod: z.ZodType;
}

export function defineSchema<Collections extends Record<string, CollectionDef>>(
  collections: Collections,
) {
  const zod = z.object(collectionsToShape(collections)).strict();
  return { collections, zod };
}
