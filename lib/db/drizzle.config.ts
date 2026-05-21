import { defineConfig } from "drizzle-kit";
import path from "path";
import { readFileSync } from "node:fs";

const useSupabase = !!(
  process.env.SUPABASE_DB_HOST && process.env.SUPABASE_DB_PASSWORD
);

const ca = useSupabase
  ? readFileSync(path.join(__dirname, "./certs/supabase-prod-ca-2021.crt"), "utf8")
  : undefined;

export default defineConfig({
  schema: path.join(__dirname, "./src/schema/index.ts"),
  dialect: "postgresql",
  dbCredentials: useSupabase
    ? {
        host: process.env.SUPABASE_DB_HOST!,
        port: Number(process.env.SUPABASE_DB_PORT ?? "5432"),
        user: process.env.SUPABASE_DB_USER ?? "postgres",
        password: process.env.SUPABASE_DB_PASSWORD!,
        database: process.env.SUPABASE_DB_NAME ?? "postgres",
        ssl: { ca: ca!, rejectUnauthorized: true },
      }
    : {
        url:
          process.env.SUPABASE_DATABASE_URL ??
          process.env.DATABASE_URL ??
          (() => {
            throw new Error("No database URL configured");
          })(),
      },
});
