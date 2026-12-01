import { defineConfig } from "tsup";

/**
 * Production bundle. Workspace packages (@ishadow/*) ship as TypeScript source, so they're
 * bundled in; their npm dependencies stay external and are listed in this package.json.
 */
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["cjs"],
  outExtension: () => ({ js: ".cjs" }),
  shims: true,
  target: "node20",
  platform: "node",
  clean: true,
  sourcemap: true,
  noExternal: [/^@ishadow\//, "better-auth", /^@better-auth\//],
});
