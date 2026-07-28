import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { requireAdmin } from "../../../modules/nikocms/auth";
import {
  loadContent,
  MAX_CONTENT_DOCUMENT_BYTES,
  RequestBodyTooLargeError,
  readJsonBody,
  saveContent,
} from "../../../modules/nikocms/content";
import { jsonNoStore } from "../../../modules/nikocms/response";
import { cmsSchema } from "../../../schemas/cms";

export const GET: APIRoute = async (context) => {
  const authError = await requireAdmin(context);

  if (authError) {
    return authError;
  }

  try {
    const content = await loadContent(env.DB, cmsSchema.zod, "draft");
    return jsonNoStore({ content });
  } catch (error) {
    console.error("Failed to load draft content.", error);
    return jsonNoStore({ error: "Could not load the draft." }, 500);
  }
};

export const PATCH: APIRoute = async (context) => {
  const authError = await requireAdmin(context);

  if (authError) {
    return authError;
  }

  if (
    !context.request.headers.get("Content-Type")?.startsWith("application/json")
  ) {
    return jsonNoStore({ error: "Expected a JSON request body." }, 415);
  }

  let input: unknown;

  try {
    input = await readJsonBody(context.request, MAX_CONTENT_DOCUMENT_BYTES);
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) {
      return jsonNoStore({ error: "The draft is too large." }, 413);
    }

    return jsonNoStore({ error: "Invalid JSON request body." }, 400);
  }

  const parsed = cmsSchema.zod.safeParse(input);

  if (!parsed.success) {
    return jsonNoStore(
      {
        error: "The draft contains invalid content.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.map(String).join("."),
          message: issue.message,
        })),
      },
      400,
    );
  }

  try {
    const content = await saveContent(
      env.DB,
      cmsSchema.zod,
      "draft",
      parsed.data,
    );
    return jsonNoStore({ content });
  } catch (error) {
    console.error("Failed to save draft content.", error);
    return jsonNoStore({ error: "Could not save the draft." }, 500);
  }
};
