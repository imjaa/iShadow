/**
 * Config entry for the Better Auth CLI only (`pnpm auth:generate`).
 * The CLI reads the plugins/fields from this instance to write the Prisma models;
 * it never connects to the database, so the Prisma client here is a stub.
 */
import { createAuth } from "./src/server";

export const auth = createAuth({
  prisma: {} as never,
  secret: "cli-only-secret-not-used-at-runtime-000000",
  baseURL: "http://localhost:4000",
  webUrl: "http://localhost:5173",
  production: false,
  google: { clientId: "cli", clientSecret: "cli" },
  sendVerificationEmail: async () => {},
  sendResetPasswordEmail: async () => {},
  onGuestLinked: async () => {},
});
