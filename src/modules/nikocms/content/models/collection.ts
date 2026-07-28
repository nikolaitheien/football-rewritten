import { z } from "astro/zod";
import { type FieldDef, fieldsToShape } from "./fields";

export type CollectionMode = "singleton" | "list";

/**
 * Sidebar bucket for this collection: "content" (default) renders under
 * "Page Content", "settings" under "Settings" — for collections that aren't
 * a single on-page section (e.g. social links, channel config) so the
 * sidebar doesn't imply a 1:1 mapping to a page section that doesn't exist.
 */
export type CollectionGroup = "content" | "settings";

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
  readonly group?: CollectionGroup;
  /**
   * For list collections only: an editable section-heading field, stored
   * alongside `items` rather than one-per-item. This is deliberately
   * separate from the page's fixed, nav-matching section label (e.g.
   * "Gallery") which lives in the component/kicker, not the CMS — this field
   * is the second, admin-editable heading shown under it.
   */
  readonly heading?: FieldDef;
  readonly zod: z.ZodType;
}

function buildListZod<Fields extends Record<string, FieldDef>>(fields: Fields) {
  return z.array(buildItemShape(fields)).default([]);
}

/**
 * Takes the heading field's `zod` value directly (rather than the whole
 * `FieldDef` and indexing `.zod` off it) — passing an indexed-access type
 * like `Heading["zod"]` into `z.object()`'s shape lets Zod v4's own generic
 * inference collapse that property back to the abstract `z.ZodType`
 * supertype, the same class of gotcha documented in fields.ts for field
 * builders. Inferring a plain type parameter from the value itself keeps it
 * concrete.
 */
function buildListWithHeadingZod<
  Fields extends Record<string, FieldDef>,
  HeadingZod extends z.ZodType,
>(fields: Fields, headingZod: HeadingZod) {
  return z
    .object({ heading: headingZod, items: buildListZod(fields) })
    .strict();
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
  group?: CollectionGroup;
}): {
  mode: "singleton";
  fields: Fields;
  itemLabelField?: keyof Fields & string;
  group?: CollectionGroup;
  zod: ReturnType<typeof buildItemShape<Fields>>;
};
export function defineCollection<
  Fields extends Record<string, FieldDef>,
  Heading extends FieldDef,
>(options: {
  mode: "list";
  fields: Fields;
  heading: Heading;
  itemLabelField?: keyof Fields & string;
  group?: CollectionGroup;
}): {
  mode: "list";
  fields: Fields;
  heading: Heading;
  itemLabelField?: keyof Fields & string;
  group?: CollectionGroup;
  zod: ReturnType<typeof buildListWithHeadingZod<Fields, Heading["zod"]>>;
};
export function defineCollection<
  Fields extends Record<string, FieldDef>,
>(options: {
  mode: "list";
  fields: Fields;
  itemLabelField?: keyof Fields & string;
  group?: CollectionGroup;
}): {
  mode: "list";
  fields: Fields;
  itemLabelField?: keyof Fields & string;
  group?: CollectionGroup;
  zod: ReturnType<typeof buildListZod<Fields>>;
};
export function defineCollection<
  Fields extends Record<string, FieldDef>,
  Heading extends FieldDef = FieldDef,
>(options: {
  mode: CollectionMode;
  fields: Fields;
  heading?: Heading;
  itemLabelField?: keyof Fields & string;
  group?: CollectionGroup;
}): {
  mode: CollectionMode;
  fields: Fields;
  heading?: Heading;
  itemLabelField?: keyof Fields & string;
  group?: CollectionGroup;
  zod:
    | ReturnType<typeof buildItemShape<Fields>>
    | ReturnType<typeof buildListZod<Fields>>
    | ReturnType<typeof buildListWithHeadingZod<Fields, Heading["zod"]>>;
} {
  const zod =
    options.mode === "singleton"
      ? buildItemShape(options.fields)
      : options.heading
        ? buildListWithHeadingZod(options.fields, options.heading.zod)
        : buildListZod(options.fields);

  return {
    mode: options.mode,
    fields: options.fields,
    heading: options.heading,
    itemLabelField: options.itemLabelField,
    group: options.group,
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
