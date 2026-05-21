const pg = require("pg");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const ca = readFileSync(
  path.resolve(__dirname, "./certs/supabase-prod-ca-2021.crt"),
  "utf8",
);
const pool = new pg.Pool({
  host: process.env.SUPABASE_DB_HOST,
  port: Number(process.env.SUPABASE_DB_PORT),
  user: process.env.SUPABASE_DB_USER,
  password: process.env.SUPABASE_DB_PASSWORD,
  database: process.env.SUPABASE_DB_NAME,
  ssl: { ca, rejectUnauthorized: true },
});
(async () => {
  await pool.query(
    "TRUNCATE TABLE monthly_summary, merchants, associations, banks, settings, users, roles RESTART IDENTITY CASCADE",
  );
  console.log("truncated");
  await pool.end();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
