import "server-only";
import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool } from "@neondatabase/serverless";

function getPooledUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is required (Neon pooled connection string)");
  }
  return url;
}

function getDirectUrl(): string {
  const url = process.env.DATABASE_URL_UNPOOLED;
  if (!url) {
    throw new Error("DATABASE_URL_UNPOOLED is required (Neon direct/unpooled connection string)");
  }
  return url;
}

const pooledUrl = getPooledUrl();
const directUrl = getDirectUrl();

const globalForDb = globalThis as typeof globalThis & {
  __sarvacartPool?: Pool;
  __sarvacartDirectPool?: Pool;
};

export const pool =
  globalForDb.__sarvacartPool ??
  new Pool({
    connectionString: pooledUrl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__sarvacartPool = pool;
}

export const directPool =
  globalForDb.__sarvacartDirectPool ??
  new Pool({
    connectionString: directUrl,
    max: 2,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__sarvacartDirectPool = directPool;
}

export const db = drizzle(pool);
export const directDb = drizzle(directPool);

export type DbPool = Pool;
