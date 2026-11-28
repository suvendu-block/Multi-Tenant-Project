import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    setupFiles: ["./src/__tests__/setup.ts"],
    globalSetup: ["./src/__tests__/globalSetup.ts"],
    // Test files share one database and seed the same emails (owner@example.com,
    // test@example.com), so they must not run in parallel or they delete each
    // other's data mid-test.
    fileParallelism: false,
    silent: false,
  },
});
