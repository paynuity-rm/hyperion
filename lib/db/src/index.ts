import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import * as schema from "./schema";

const { Pool } = pg;

const supaHost = process.env.SUPABASE_DB_HOST;
const supaPassword = process.env.SUPABASE_DB_PASSWORD;
const useComponents = Boolean(supaHost && supaPassword);

const url = useComponents
  ? undefined
  : (process.env.SUPABASE_DATABASE_URL ?? process.env.DATABASE_URL);

if (!useComponents && !url) {
  throw new Error(
    "Set SUPABASE_DB_HOST + SUPABASE_DB_PASSWORD, or DATABASE_URL/SUPABASE_DATABASE_URL.",
  );
}

const isSupabase =
  useComponents || (url ? /supabase\.(co|com|in)/i.test(url) : false);
const wantsSsl =
  isSupabase ||
  (url ? /[?&]sslmode=(require|verify-ca|verify-full)/i.test(url) : false);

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

export const pool = useComponents
  ? new Pool({
      host: supaHost!,
      port: Number(process.env.SUPABASE_DB_PORT ?? 5432),
      user: process.env.SUPABASE_DB_USER ?? "postgres",
      password: supaPassword!,
      database: process.env.SUPABASE_DB_NAME ?? "postgres",
      ssl,
    })
  : new Pool({ connectionString: url!, ssl });
export const db = drizzle(pool, { schema });

export * from "./schema";
