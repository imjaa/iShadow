import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

export * from "./generated/prisma/client";

/**
 * Creates a Prisma client on the node-postgres driver adapter (Prisma 7).
 * Prefer `getPrisma()`; use this directly only when you need a separate client (e.g. tests).
 */
export function createPrismaClient(databaseUrl: string) {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
}

// One client per process. Kept on globalThis so `tsx watch` reloads don't open new pools.
const globalForPrisma = globalThis as unknown as { __shadowspeakPrisma?: PrismaClient };

export function getPrisma(databaseUrl: string): PrismaClient {
  globalForPrisma.__shadowspeakPrisma ??= createPrismaClient(databaseUrl);
  return globalForPrisma.__shadowspeakPrisma;
}
