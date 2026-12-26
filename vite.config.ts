import { defineConfig } from "vite";

export default defineConfig({
  build: {
    // Keep the icon library's parallel reads below the Amplify build worker's file limit.
    rollupOptions: { maxParallelFileOps: 48 },
  },
});
