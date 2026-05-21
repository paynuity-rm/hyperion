const pg = require("pg");
const { readFileSync } = require("node:fs");
const ca = readFileSync("./certs/supabase-prod-ca-2021.crt", "utf8");
const pool = new pg.Pool({
  host: process.env.SUPABASE_DB_HOST,
  port: Number(process.env.SUPABASE_DB_PORT),
  user: process.env.SUPABASE_DB_USER,
  password: process.env.SUPABASE_DB_PASSWORD,
  database: process.env.SUPABASE_DB_NAME,
  ssl: { ca, rejectUnauthorized: true },
});
(async () => {
  const r = await pool.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename");
  console.log(r.rows.map(x => x.tablename).join("\n"));
  await pool.end();
})();
