// Creates the test database if needed and applies the migrations, once per test run.
import { execSync } from "node:child_process";
import pg from "pg";
import { testDatabaseUrl } from "./env";

export default async function setup() {
  const url = testDatabaseUrl();
  if (!url) return; // no database configured: database tests are skipped
  const target = new URL(url);
  const name = target.pathname.slice(1);
  const admin = new URL(url);
  admin.pathname = "/postgres";
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
  if (exists.rowCount === 0) await client.query(`CREATE DATABASE "${name.replace(/"/g, "")}"`);
  await client.end();
  execSync("npx prisma migrate deploy", { env: { ...process.env, DIRECT_URL: url, DATABASE_URL: url }, stdio: "ignore" });
}
