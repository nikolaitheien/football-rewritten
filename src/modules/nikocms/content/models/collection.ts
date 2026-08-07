import { z } from "astro/zod";
import { type FieldDef, fieldsToShape } from "./fields";

export type CollectionMode = "singleton" | "list";

/**
 * Sidebar bucket for this collection: "content" (default) renders under
 * "Page Content", "general" under "General" — for collections that aren't
 * a single on-page section (e.g. social links, channel config) so the
 * sidebar doesn't imply a 1:1 mapping to a page section that doesn't exist.
 */
export type CollectionGroup = "content" | "general";

/**
 * Resolves each field's own default (every field builder in `fields.ts`
 * sets one) into a plain object — used to give a collection-level object
 * schema a *complete* `.default()` value, so that a schema change adding a
 * brand-new collection/section (a key that's simply absent from
 * already-stored content, not just one of its fields) still parses old
 * documents instead of throwing. A bare `.default({})` wouldn't do this:
 * Zod substitutes a `.default()` value verbatim rather than re-parsing it,
 * so an empty object would skip every field's own default too.
 */
function defaultForFields<Fields extends Record<string, FieldDef>>(
  fields: Fields,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(fields)) {
    result[key] = field.zod.parse(undefined);
  }
  return result;
}

function buildItemShape<Fields extends Record<string, FieldDef>>(
  fields: Fields,
) {
  const shape = z.object(fieldsToShape(fields)).strict();
  // Zod v4's `.default()` overloads compute their expected argument type by
  // re-deriving the object's shape from `Fields` inline (not via `z.infer`),
  // which TypeScript can't prove a generically-built `Record` matches —
  // this is a type-level-only mismatch (defaultForFields resolves the same
  // per-field defaults Zod itself would), so the cast is safe. Must stay
  // lazy (a callback, not a precomputed value): fields with `required: true`
  // have no default and throw inside defaultForFields, which is fine for a
  // default that's never actually needed (e.g. every current collection is
  // already present in stored content) but would blow up eagerly for every
  // collection/list-item shape at schema-definition time otherwise.
  return shape.default(() => defaultForFields(fields) as never);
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
  /**
   * For list collections only: an editable section-level background image,
   * stored alongside `items`/`heading` rather than one-per-item — for
   * sections with a single shared backdrop (e.g. a pricing band photo)
   * rather than per-item imagery.
   */
  readonly image?: FieldDef;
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
    .strict()
    .default(() => ({ heading: headingZod.parse(undefined), items: [] }));
}

/** Same rationale as buildListWithHeadingZod above, extended with a second optional collection-level field. */
function buildListWithHeadingAndImageZod<
  Fields extends Record<string, FieldDef>,
  HeadingZod extends z.ZodType,
  ImageZod extends z.ZodType,
>(fields: Fields, headingZod: HeadingZod, imageZod: ImageZod) {
  return z
    .object({
      heading: headingZod,
      image: imageZod,
      items: buildListZod(fields),
    })
    .strict()
    .default(() => ({
      heading: headingZod.parse(undefined),
      image: imageZod.parse(undefined),
      items: [],
    }));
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
  Image extends FieldDef,
>(options: {
  mode: "list";
  fields: Fields;
  heading: Heading;
  image: Image;
  itemLabelField?: keyof Fields & string;
  group?: CollectionGroup;
}): {
  mode: "list";
  fields: Fields;
  heading: Heading;
  image: Image;
  itemLabelField?: keyof Fields & string;
  group?: CollectionGroup;
  zod: ReturnType<
    typeof buildListWithHeadingAndImageZod<Fields, Heading["zod"], Image["zod"]>
  >;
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
  Image extends FieldDef = FieldDef,
>(options: {
  mode: CollectionMode;
  fields: Fields;
  heading?: Heading;
  image?: Image;
  itemLabelField?: keyof Fields & string;
  group?: CollectionGroup;
}): {
  mode: CollectionMode;
  fields: Fields;
  heading?: Heading;
  image?: Image;
  itemLabelField?: keyof Fields & string;
  group?: CollectionGroup;
  zod:
    | ReturnType<typeof buildItemShape<Fields>>
    | ReturnType<typeof buildListZod<Fields>>
    | ReturnType<typeof buildListWithHeadingZod<Fields, Heading["zod"]>>
    | ReturnType<
        typeof buildListWithHeadingAndImageZod<
          Fields,
          Heading["zod"],
          Image["zod"]
        >
      >;
} {
  const zod =
    options.mode === "singleton"
      ? buildItemShape(options.fields)
      : options.heading && options.image
        ? buildListWithHeadingAndImageZod(
            options.fields,
            options.heading.zod,
            options.image.zod,
          )
        : options.heading
          ? buildListWithHeadingZod(options.fields, options.heading.zod)
          : buildListZod(options.fields);

  return {
    mode: options.mode,
    fields: options.fields,
    heading: options.heading,
    image: options.image,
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
