// Unit tests for the Android app and the shared packages it uses. Upstream runs
// these from its root vitest config, which belongs to the desktop app, so this
// repo keeps its own copy of the node project's settings.
import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    root: fileURLToPath(new URL("..", import.meta.url)),
    globals: true,
    restoreMocks: true,
    environment: "node",
    include: ["apps/mobile/src/**/*.test.ts", "packages/*/src/**/*.test.ts"],
    exclude: [...configDefaults.exclude, "**/*.dom.test.ts"],
  },
});
