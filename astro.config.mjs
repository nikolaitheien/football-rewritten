import tailwindcss from "@tailwindcss/vite";
import tina from "@tinacms/astro/integration";
import { tinaAdminDevRedirect } from "@tinacms/astro/vite";
import { defineConfig } from "astro/config";
import icon from "astro-icon";

export default defineConfig({
  integrations: [tina(), icon()],

  vite: {
    plugins: [tailwindcss(), tinaAdminDevRedirect()],
  },
});
