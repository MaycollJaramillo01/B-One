import { once } from "node:events";
for (const name of [
  "DATABASE_URL",
  "APP_URL",
  "WOMPI_PUBLIC_KEY",
  "WOMPI_EVENTS",
  "WOMPI_INTEGRITY",
  "OPENAI_API_KEY",
  "SMTP_URL",
])
  delete process.env[name];
Object.assign(process.env, {
  NODE_ENV: "test",
  TEST_DB: "memory",
  PORT: "4321",
});
const { sql, password } = await import("../server/db.js");
await sql(
  "INSERT INTO users(name,email,admin,password) VALUES('Admin de pruebas','testing@example.test',true,$1)",
  [await password("Solo-para-pruebas-4321")],
);
await import("../server/index.js");
