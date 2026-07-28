import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { requireAdmin } from "../../../modules/nikocms/auth";
import {
  hasUnpublishedContent,
  publishContent,
} from "../../../modules/nikocms/content";
import { jsonNoStore } from "../../../modules/nikocms/response";
import { cmsSchema } from "../../../schemas/cms";

export const GET: APIRoute = async (context) => {
  const authError = await requireAdmin(context);

  if (authError) {
    return authError;
  }

  try {
    const hasUnpublishedChanges = await hasUnpublishedContent(
      env.DB,
      cmsSchema.zod,
    );
    return jsonNoStore({ hasUnpublishedChanges });
  } catch (error) {
    console.error("Failed to compare draft and published content.", error);
    return jsonNoStore(
      { error: "Could not check the publishing status." },
      500,
    );
  }
};

export const POST: APIRoute = async (context) => {
  const authError = await requireAdmin(context);

  if (authError) {
    return authError;
  }

  try {
    await publishContent(env.DB, cmsSchema.zod);
  } catch (error) {
    console.error("Failed to publish content.", error);
    return jsonNoStore({ error: "Could not publish the draft." }, 500);
  }

  return jsonNoStore({ hasUnpublishedChanges: false });
};
