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
