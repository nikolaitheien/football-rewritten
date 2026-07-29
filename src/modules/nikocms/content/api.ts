import type { z } from "astro/zod";

export const CONTENT_STATES = ["draft", "published"] as const;
export type ContentState = (typeof CONTENT_STATES)[number];

export const MAX_CONTENT_DOCUMENT_BYTES = 512 * 1024;

interface ContentRow {
  doc: string;
}

export async function loadContent<Schema extends z.ZodType>(
  database: D1Database,
  schema: Schema,
  state: ContentState,
): Promise<z.infer<Schema>> {
  const row = await database
    .prepare("SELECT doc FROM content WHERE state = ?1")
    .bind(state)
    .first<ContentRow>();

  if (!row) {
    throw new Error(`Content state "${state}" does not exist.`);
  }

  let document: unknown;

  try {
    document = JSON.parse(row.doc);
  } catch (error) {
    throw new Error(`Content state "${state}" contains invalid JSON.`, {
      cause: error,
    });
  }

  return schema.parse(document);
}

export async function saveContent<Schema extends z.ZodType>(
  database: D1Database,
  schema: Schema,
  state: ContentState,
  input: unknown,
): Promise<z.infer<Schema>> {
  const content = schema.parse(input);
  const serializedContent = JSON.stringify(content);

  if (
    new TextEncoder().encode(serializedContent).byteLength >
    MAX_CONTENT_DOCUMENT_BYTES
  ) {
    throw new Error(
      `Content state "${state}" exceeds the maximum document size.`,
    );
  }

  const result = await database
    .prepare(
      `INSERT INTO content (state, doc, updated_at)
       VALUES (?1, ?2, unixepoch())
       ON CONFLICT(state) DO UPDATE SET
         doc = excluded.doc,
         updated_at = excluded.updated_at`,
    )
    .bind(state, serializedContent)
    .run();

  if (!result.success) {
    throw new Error(`Failed to save content state "${state}".`);
  }

  return content;
}

export async function hasUnpublishedContent<Schema extends z.ZodType>(
  database: D1Database,
  schema: Schema,
) {
  const draft = await loadContent(database, schema, "draft");
  const published = await loadContent(database, schema, "published");
  return JSON.stringify(draft) !== JSON.stringify(published);
}

export async function publishContent<Schema extends z.ZodType>(
  database: D1Database,
  schema: Schema,
) {
  const draft = await loadContent(database, schema, "draft");
  return saveContent(database, schema, "published", draft);
}

export async function discardContent<Schema extends z.ZodType>(
  database: D1Database,
  schema: Schema,
) {
  const published = await loadContent(database, schema, "published");
  return saveContent(database, schema, "draft", published);
}
