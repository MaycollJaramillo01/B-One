import pg from "pg";
import { scrypt, randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { mkdirSync } from "node:fs";
export const env = process.env;
export const prod = env.NODE_ENV === "production";
export const preview = env.VERCEL === "1" && env.VERCEL_ENV === "preview";
export const origin =
  env.APP_URL ||
  (env.VERCEL_URL ? "https://" + env.VERCEL_URL : "") ||
  "http://127.0.0.1:" + (env.PORT || 4317);
if (
  prod &&
  (!env.DATABASE_URL ||
    !origin.startsWith("https://") ||
    new URL(origin).origin !== origin)
)
  throw Error("Define DATABASE_URL y APP_URL HTTPS sin barra final");
export const local = !prod && !env.DATABASE_URL;
let db;
if (!local)
  db = new pg.Pool({
    connectionString: env.DATABASE_URL,
    max: env.VERCEL ? 3 : 10,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 15000,
  });
else {
  const { PGlite } = await import("@electric-sql/pglite");
  mkdirSync(".data", { recursive: true });
  db = new PGlite(env.TEST_DB === "memory" ? undefined : ".data/postgres");
}
export const sql = async (stmt, params = []) =>
  (await db.query(stmt, params)).rows;
export const one = async (...args) => (await sql(...args))[0];
export const close = () => (local ? db.close() : db.end());
export const hash = (s) => createHash("sha256").update(s).digest("hex");
export async function password(value, existing) {
  const salt = existing?.split(":")[0] || randomBytes(16).toString("hex");
  const key = await promisify(scrypt)(value, salt, 64, {
    N: 131072,
    r: 8,
    p: 1,
    maxmem: 160 * 1024 * 1024,
  });
  if (existing)
    return timingSafeEqual(key, Buffer.from(existing.split(":")[1], "hex"));
  return salt + ":" + key.toString("hex");
}
for (const stmt of [
  `CREATE TABLE IF NOT EXISTS users(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text UNIQUE NOT NULL, name text NOT NULL, password text NOT NULL, admin boolean DEFAULT false, active boolean DEFAULT true, profile jsonb DEFAULT '{}', created timestamptz DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS sessions(token text PRIMARY KEY, owner uuid REFERENCES users ON DELETE CASCADE, expires timestamptz NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS purchases(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),owner uuid REFERENCES users NOT NULL,items jsonb NOT NULL,amount int NOT NULL,status text DEFAULT 'PENDING',provider text NOT NULL,tx text UNIQUE,created timestamptz DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS reports(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),owner uuid REFERENCES users NOT NULL, product text NOT NULL,answers jsonb NOT NULL,result jsonb NOT NULL,done jsonb DEFAULT '[]',created timestamptz DEFAULT now(),UNIQUE(owner,product))`,
  `CREATE TABLE IF NOT EXISTS messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text,email text,body text,sent boolean DEFAULT false,created timestamptz DEFAULT now())`,
  "CREATE INDEX IF NOT EXISTS purchase_owner ON purchases(owner)",
  "CREATE TABLE IF NOT EXISTS definitions(id text PRIMARY KEY,live jsonb,draft jsonb,revision int NOT NULL,archived boolean NOT NULL,created timestamptz DEFAULT now())",
  "ALTER TABLE reports ADD COLUMN IF NOT EXISTS timeline jsonb NOT NULL DEFAULT '[]'",
  "ALTER TABLE reports ADD COLUMN IF NOT EXISTS attempt integer NOT NULL DEFAULT 1",
  "CREATE UNIQUE INDEX IF NOT EXISTS report_attempts ON reports(owner,product,attempt)",
  "ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_owner_product_key",
  "CREATE UNIQUE INDEX IF NOT EXISTS certificate_codes ON reports ((result->'certificate'->>'code'))",
  "DELETE FROM sessions WHERE expires<now()",
])
  await sql(stmt);
