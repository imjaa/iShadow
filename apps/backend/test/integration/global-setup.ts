import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPrismaClient } from "@ishadow/db";

export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgresql://ishadow:ishadow@localhost:5433/ishadow_test";

/** Applies the migrations to the throwaway test database once per run. */
export default async function setup() {
  const prisma = createPrismaClient(TEST_DATABASE_URL);
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    throw new Error(`Test database not reachable at ${TEST_DATABASE_URL}. Start it with: docker compose --profile test up -d --wait postgres-test`);
  } finally {
    await prisma.$disconnect();
  }
  const dbPackage = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../packages/db");
  execSync("npx prisma migrate deploy", { cwd: dbPackage, env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL }, stdio: "pipe" });
}
