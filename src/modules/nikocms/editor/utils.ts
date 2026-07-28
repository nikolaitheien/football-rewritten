import type { FieldDef } from "../content/models";

/** A reasonable empty value for a field, used when adding a new list/repeater item. */
export function defaultFieldValue(field: FieldDef): unknown {
  const parsed = field.zod.safeParse(undefined);
  if (parsed.success) return parsed.data;

  switch (field.fieldType) {
    case "number":
      return 0;
    case "boolean":
      return false;
    case "enum":
      return field.values?.[0] ?? "";
    case "repeater":
    case "objectList":
      return [];
    default:
      return "";
  }
}

export function defaultItemValue(fields: Record<string, FieldDef>) {
  const item: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(fields)) {
    item[key] = defaultFieldValue(field);
  }
  return item;
}

/** "socialLinks" -> "Social Links" */
export function collectionLabel(key: string) {
  const spaced = key.replace(/([A-Z])/g, " $1");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function itemLabel(
  item: Record<string, unknown>,
  index: number,
  itemLabelField?: string,
) {
  const raw = itemLabelField ? item[itemLabelField] : undefined;
  return typeof raw === "string" && raw.trim() ? raw : `Item ${index + 1}`;
}
