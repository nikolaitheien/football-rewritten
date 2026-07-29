import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { requireAdmin } from "../../../modules/nikocms/auth";
import { discardContent } from "../../../modules/nikocms/content";
import { jsonNoStore } from "../../../modules/nikocms/response";
import { cmsSchema } from "../../../schemas/cms";

export const POST: APIRoute = async (context) => {
  const authError = await requireAdmin(context);

  if (authError) {
    return authError;
  }

  try {
    await discardContent(env.DB, cmsSchema.zod);
  } catch (error) {
    console.error("Failed to discard draft content.", error);
    return jsonNoStore({ error: "Could not discard the draft." }, 500);
  }

  return jsonNoStore({ hasUnpublishedChanges: false });
};
