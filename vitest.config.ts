import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: [
        "lib/r2Quota.ts",
        "lib/r2Usage.ts",
        "lib/mediaOptimize.ts",
        "lib/storage.ts",
        "lib/permissions.ts",
        "lib/serverPermissions.ts",
        "lib/passwordPolicy.ts",
        "lib/errors.ts",
        "lib/sanitizeHtml.ts",
        "lib/data/prestationsCatalog.ts",
        "app/api/admin/r2-usage/route.ts",
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
    },
  },
});
