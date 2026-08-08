import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { requireAdmin } from "../../../../modules/nikocms/auth";
import {
  MediaUploadError,
  replaceMediaObject,
} from "../../../../modules/nikocms/media";
import { jsonNoStore } from "../../../../modules/nikocms/response";

/** Overwrites an existing media object with a browser-recompressed version of the same image (see unoptimized.ts). */
export const POST: APIRoute = async (context) => {
  const authError = await requireAdmin(context);

  if (authError) {
    return authError;
  }

  let formData: FormData;

  try {
    formData = await context.request.formData();
  } catch {
    return jsonNoStore({ error: "The upload could not be read." }, 400);
  }

  const key = formData.get("key");
  const file = formData.get("file");

  if (typeof key !== "string" || !(file instanceof File)) {
    return jsonNoStore({ error: "A key and file are required." }, 400);
  }

  try {
    await replaceMediaObject(env.MEDIA, key, file);
    return jsonNoStore({ ok: true });
  } catch (error) {
    if (error instanceof MediaUploadError) {
      return jsonNoStore({ error: error.message }, error.status);
    }

    console.error("Failed to replace media object.", error);
    return jsonNoStore({ error: "The file could not be replaced." }, 500);
  }
};
