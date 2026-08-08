import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { serveMediaObject } from "@/modules/nikocms/media";

export const prerender = false;

export const GET: APIRoute = async ({ params, request, locals }) => {
  return serveMediaObject(
    env.MEDIA,
    params.key ?? "",
    request,
    locals.cfContext.waitUntil.bind(locals.cfContext),
  );
};
