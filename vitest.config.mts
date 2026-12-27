import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["tests/*.test.{js,ts}"],
    hookTimeout: 120_000, // the first run downloads a MongoDB binary
  },
});
