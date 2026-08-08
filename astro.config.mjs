import cloudflare from "@astrojs/cloudflare";
import sitemap from "@astrojs/sitemap";
import svelte from "@astrojs/svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";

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

  // Self-hosted (via Fontsource's data, no third-party requests at
  // runtime — matches the existing `font-src 'self'` CSP in
  // middleware.ts) and scoped to exactly the weights/styles each family
  // is used at, so no unused cuts are ever downloaded. See
  // src/styles/globals.css for how each cssVariable feeds Tailwind's
  // `--font-*` theme keys, and Layout.astro for where each is emitted.
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: "Oxanium",
      cssVariable: "--font-oxanium",
      weights: [700],
      styles: ["normal"],
      fallbacks: ["ui-sans-serif", "system-ui", "sans-serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Barlow",
      cssVariable: "--font-barlow",
      weights: [400, 500, 600],
      styles: ["normal"],
      fallbacks: ["ui-sans-serif", "system-ui", "sans-serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "IBM Plex Mono",
      cssVariable: "--font-ibm-plex-mono",
      weights: [500, 600],
      styles: ["normal"],
      fallbacks: ["ui-monospace", "SFMono-Regular", "monospace"],
    },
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
