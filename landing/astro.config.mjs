import { defineConfig } from "astro/config";

export default defineConfig({
  base: "/landing",
  outDir: "../dist/landing",
  devToolbar: { enabled: false },
});
