import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import * as schema from "./schema";

const { Pool } = pg;

const url = process.env.SUPABASE_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL or SUPABASE_DATABASE_URL must be set. Did you forget to provision a database?",
  );
}
const isSupabase = /supabase\.(co|com|in)/i.test(url);
const wantsSsl = isSupabase || /[?&]sslmode=(require|verify-ca|verify-full)/i.test(url);

let ssl: false | { ca: string; rejectUnauthorized: boolean } = false;
if (wantsSsl) {
  const here = dirname(fileURLToPath(import.meta.url));
  const caPath = resolve(here, "../certs/supabase-prod-ca-2021.crt");
  try {
    const ca = readFileSync(caPath, "utf8");
    ssl = { ca, rejectUnauthorized: true };
  } catch {
    ssl = { ca: "", rejectUnauthorized: false };
  }
}

export const pool = new Pool({ connectionString: url, ssl });
export const db = drizzle(pool, { schema });

export * from "./schema";
