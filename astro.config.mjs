import cloudflare from "@astrojs/cloudflare";
import sitemap from "@astrojs/sitemap";
import svelte from "@astrojs/svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// TODO: swap for the real custom domain once one is attached.
const SITE_URL = "https://football-rewritten.nikolaitheien.workers.dev";

// https://astro.build/config
export default defineConfig({
  output: "server",
  site: SITE_URL,
  integrations: [
    svelte(),
    // @astrojs/sitemap can't enumerate SSR routes that take dynamic params
    // (it has no way to know what values they'd take), but "/" has none —
    // it's discovered from the route manifest same as a prerendered page
    // would be, no `customPages` needed.
    sitemap(),
  ],

  session: {
    ttl: 60 * 60 * 24,
    cookie: {
      name: "football-rewritten-admin",
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },

  adapter: cloudflare({
    imageService: "passthrough",
  }),
});
