import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { requireAdmin } from "../../../modules/nikocms/auth";
import {
  MAX_MEDIA_UPLOAD_REQUEST_BYTES,
  MediaUploadError,
  storeMediaObject,
} from "../../../modules/nikocms/media";
import { jsonNoStore } from "../../../modules/nikocms/response";

export const POST: APIRoute = async (context) => {
  const authError = await requireAdmin(context);

  if (authError) {
    return authError;
  }

  if (
    !context.request.headers
      .get("Content-Type")
      ?.startsWith("multipart/form-data")
  ) {
    return jsonNoStore({ error: "Expected a multipart form upload." }, 415);
  }

  const declaredLength = Number(context.request.headers.get("Content-Length"));

  if (
    Number.isFinite(declaredLength) &&
    declaredLength > MAX_MEDIA_UPLOAD_REQUEST_BYTES
  ) {
    return jsonNoStore({ error: "The upload is too large." }, 413);
  }

  let formData: FormData;

  try {
    formData = await context.request.formData();
  } catch {
    return jsonNoStore({ error: "The upload could not be read." }, 400);
  }

  const file = formData.get("file");
  const kind = formData.get("kind");

  if (!(file instanceof File)) {
    return jsonNoStore({ error: "Choose a file to upload." }, 400);
  }

  if (kind !== "image" && kind !== "video") {
    return jsonNoStore({ error: "Choose a valid media type." }, 400);
  }

  try {
    const media = await storeMediaObject(env.MEDIA, kind, file);
    return jsonNoStore({ media }, 201);
  } catch (error) {
    if (error instanceof MediaUploadError) {
      return jsonNoStore({ error: error.message }, error.status);
    }

    console.error("Unexpected media upload failure.", error);
    return jsonNoStore({ error: "The file could not be uploaded." }, 500);
  }
};
