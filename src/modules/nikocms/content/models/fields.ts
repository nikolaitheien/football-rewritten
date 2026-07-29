import { z } from "astro/zod";

/**
 * Every field builder returns both a Zod validator (the single source of
 * truth for persistence/validation) and enough metadata to drive a generic
 * admin UI field registry later — one definition feeds both, so adding a
 * field to a project's schema never requires writing new UI code.
 *
 * Builders deliberately do NOT annotate their return type as `FieldDef<...>`
 * — that would widen each field's `zod` property to the abstract `z.ZodType`
 * supertype, which breaks Zod v4's object-shape inference (every collection
 * would infer as `Record<string, unknown>` instead of its real shape).
 * `FieldDef` below exists only as a loose generic constraint for
 * `defineCollection`, never as a concrete return annotation.
 */
export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "boolean"
  | "datetime"
  | "enum"
  | "image"
  | "repeater"
  | "objectList";

export interface FieldDef {
  readonly fieldType: FieldType;
  readonly label?: string;
  readonly zod: z.ZodType;
  /** For image fields: which kind of media picker/preview to render. */
  readonly mediaKind?: "image" | "video";
  /** For enum fields: the admin UI's <select> options (avoids re-deriving them from the zod schema). */
  readonly values?: readonly string[];
  /** For repeater fields: the field definition shared by every item. */
  readonly itemField?: FieldDef;
  /** For objectList fields: the field definitions of each item's shape. */
  readonly itemFields?: Record<string, FieldDef>;
}

/**
 * Shared by `defineCollection`'s item-shape builder and `objectList`'s
 * item-shape builder — both need to turn a `Record<string, FieldDef>` into
 * a Zod shape while keeping each field's real inferred type (see the module
 * doc comment above for why the return type must stay uninannotated).
 */
export function fieldsToShape<Fields extends Record<string, FieldDef>>(
  fields: Fields,
) {
  const shape = {} as { [K in keyof Fields]: Fields[K]["zod"] };
  for (const [key, field] of Object.entries(fields)) {
    (shape as Record<string, z.ZodType>)[key] = field.zod;
  }
  return shape;
}

interface TextOptions {
  label?: string;
  required?: boolean;
  maxLength?: number;
  default?: string;
}

function textLike(fieldType: "text" | "textarea", options: TextOptions = {}) {
  let schema = z.string();
  if (options.maxLength) schema = schema.max(options.maxLength);

  const zod = options.required
    ? schema.min(1)
    : schema.default(options.default ?? "");

  return { fieldType, label: options.label, zod };
}

export const text = (options?: TextOptions) => textLike("text", options);
export const textarea = (options?: TextOptions) =>
  textLike("textarea", options);

/**
 * A `text` field (same admin UI, plain input) whose zod validator also
 * rejects anything but an https:// URL — every URL-shaped field in this
 * project's schema (CTA/social/channel links) renders straight into an
 * `href`, so a `javascript:` value would otherwise execute on click. Plain
 * `http://` is rejected too: every real destination here (Steam, Patreon,
 * Discord, YouTube, X) only ever serves https anyway.
 */
export function url(options?: TextOptions) {
  const field = textLike("text", options);
  return {
    ...field,
    zod: field.zod.refine(
      (value) => value === "" || /^https:\/\//i.test(value),
      { message: "Must be a valid https:// URL." },
    ),
  };
}

export function number(
  options: { label?: string; required?: boolean; default?: number } = {},
) {
  const base = z.number();
  const zod = options.required ? base : base.default(options.default ?? 0);
  return { fieldType: "number" as const, label: options.label, zod };
}

export function boolean(options: { label?: string; default?: boolean } = {}) {
  return {
    fieldType: "boolean" as const,
    label: options.label,
    zod: z.boolean().default(options.default ?? false),
  };
}

export function datetime(options: { label?: string; required?: boolean } = {}) {
  const base = z.iso.datetime({ offset: true });
  const zod = options.required ? base : base.optional().default("");
  return { fieldType: "datetime" as const, label: options.label, zod };
}

export function enumField<const T extends readonly [string, ...string[]]>(
  values: T,
  options: { label?: string; default?: T[number] } = {},
) {
  const base = z.enum(values);
  const zod =
    options.default !== undefined ? base.default(options.default) : base;
  return { fieldType: "enum" as const, label: options.label, values, zod };
}

export function image(
  options: { label?: string; kind?: "image" | "video" } = {},
) {
  return {
    fieldType: "image" as const,
    label: options.label,
    mediaKind: options.kind ?? "image",
    zod: z.string().default(""),
  };
}

/** A list of a single primitive-ish field, e.g. a pricing tier's bullet list of plain strings. */
export function repeater(
  itemField: FieldDef,
  options: { label?: string; maxItems?: number } = {},
) {
  let zod = z.array(itemField.zod);
  if (options.maxItems) zod = zod.max(options.maxItems);
  return {
    fieldType: "repeater" as const,
    label: options.label,
    itemField,
    zod: zod.default([]),
  };
}

/** A list of structured objects, e.g. About's stat rows ({ value, label }). */
export function objectList<Fields extends Record<string, FieldDef>>(
  itemFields: Fields,
  options: { label?: string; maxItems?: number } = {},
) {
  let zod = z.array(z.object(fieldsToShape(itemFields)).strict());
  if (options.maxItems) zod = zod.max(options.maxItems);
  return {
    fieldType: "objectList" as const,
    label: options.label,
    itemFields,
    zod: zod.default([]),
  };
}
