import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Integration files share one database; run files one at a time.
    fileParallelism: false,
    projects: [
      {
        test: { name: "unit", include: ["test/unit/**/*.test.ts"], environment: "node" },
      },
      {
        // Needs the throwaway Postgres: `pnpm test:integration` starts it (docker compose --profile test).
        test: {
          name: "integration",
          include: ["test/integration/**/*.test.ts"],
          environment: "node",
          globalSetup: ["test/integration/global-setup.ts"],
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
