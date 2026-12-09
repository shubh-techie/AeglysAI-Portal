import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { approvedEventMedia } from "./src/data/aegythonApprovedMedia.ts";

export default defineConfig({
  // GitHub Pages serves the custom domain from its root.
  site: "https://aeglysai.com",
  base: "/",
  output: "static",
  trailingSlash: "always",
  vite: { plugins: [approvedEventMedia] },
  integrations: [sitemap({ filter: (page) => !page.endsWith("/404/") })],
});
