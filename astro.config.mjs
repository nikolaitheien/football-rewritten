import tailwindcss from "@tailwindcss/vite";
import tina from "@tinacms/astro/integration";
import { tinaAdminDevRedirect } from "@tinacms/astro/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  integrations: [tina()],

  vite: {
    plugins: [tailwindcss(), tinaAdminDevRedirect()],
  },
});
