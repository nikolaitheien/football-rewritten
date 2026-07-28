import { defineMiddleware } from "astro:middleware";
import { isAdminRequest } from "./modules/nikocms/auth";

export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.isAdmin = await isAdminRequest(context);

  const response = await next();

  if (context.locals.isAdmin && !context.url.pathname.startsWith("/media/")) {
    response.headers.set("Cache-Control", "private, no-store");
  }

  return response;
});
