import { defineConfig } from "vitest/config";

// The words of every app (SISTEMA.md §19.6). Plain unit tests: no DOM and no
// network. Each app's messages join src/ as its builder adds them.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
  },
});
