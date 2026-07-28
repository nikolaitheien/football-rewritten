import cloudflare from "@astrojs/cloudflare";
import svelte from "@astrojs/svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
  output: "server",
  // TODO: swap for the real custom domain once one is attached.
  site: "https://football-rewritten.nikolaitheien.workers.dev",
  integrations: [svelte()],

  session: {
    ttl: 60 * 60 * 24,
    cookie: {
      name: "football-rewritten-admin",
      httpOnly: true,
      // Lax, not Strict: the cookie is first set on the redirect back from
      // Cloudflare Access, and browsers drop Strict cookies on the final
      // hop of a top-level navigation whose chain crossed a site boundary
      // earlier (Access's domain), even though that hop lands back on this
      // site. CSRF protection for state-changing requests is handled
      // independently via Origin-header checks (isSameOriginRequest in
      // nikocms's requireAdmin), not via SameSite, so Lax doesn't weaken it.
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },

  adapter: cloudflare({
    // No Cloudflare Images binding provisioned yet — on-the-fly image
    // transforms are a Phase C concern (upload pipeline), not needed to
    // just serve already-uploaded R2 assets through /media.
    imageService: "passthrough",
  }),
});
