import { defineConfig } from "astro/config";

export default defineConfig({
  outDir: "../dist",
  // Vite already cleaned dist and built the simulator there.
  vite: { build: { emptyOutDir: false } },
  devToolbar: { enabled: false },
});
