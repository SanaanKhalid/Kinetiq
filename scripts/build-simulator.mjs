import { rename } from "node:fs/promises";
import { build } from "vite";

await build();

// Keep assets and public data at their existing URLs. Astro supplies the home page.
await rename("dist/index.html", "dist/simulator.html");
