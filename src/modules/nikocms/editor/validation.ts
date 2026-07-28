import type { z } from "astro/zod";

export type DraftValidationResult<T> =
  | { success: true; content: T }
  | { success: false; message: string };

export function validateDraft<Schema extends z.ZodType>(
  schema: Schema,
  content: unknown,
): DraftValidationResult<z.infer<Schema>> {
  const result = schema.safeParse(content);

  if (result.success) {
    return { success: true, content: result.data };
  }

  const issue = result.error.issues[0];
  const field = issue?.path.length
    ? issue.path.map(String).join(" → ")
    : "Draft";

  return {
    success: false,
    message: issue ? `${field}: ${issue.message}` : "The draft is invalid.",
  };
}
