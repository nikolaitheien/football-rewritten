import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { requireAdmin } from "../../../../modules/nikocms/auth";
import { listUnoptimizedMedia } from "../../../../modules/nikocms/media";
import { jsonNoStore } from "../../../../modules/nikocms/response";

/** Lists images uploaded before client-side compression existed, so an admin can walk them in the browser and replace each with a recompressed version (see replace.ts). */
export const GET: APIRoute = async (context) => {
  const authError = await requireAdmin(context);

  if (authError) {
    return authError;
  }

  const cursor = context.url.searchParams.get("cursor") ?? undefined;

  try {
    const result = await listUnoptimizedMedia(env.MEDIA, { cursor });
    return jsonNoStore(result);
  } catch (error) {
    console.error("Failed to list unoptimized media.", error);
    return jsonNoStore({ error: "Could not list media." }, 500);
  }
};
