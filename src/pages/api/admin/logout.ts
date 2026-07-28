import type { APIRoute } from "astro";
import { endAdminSession, requireAdmin } from "../../../modules/nikocms/auth";
import { jsonNoStore } from "../../../modules/nikocms/response";

export const POST: APIRoute = async (context) => {
  const authError = await requireAdmin(context);

  if (authError) {
    return authError;
  }

  endAdminSession(context.session);
  return jsonNoStore({ ok: true });
};
