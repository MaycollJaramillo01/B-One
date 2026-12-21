import { sql, close, password } from "./db.js";
import { z } from "zod";
import { randomBytes } from "node:crypto";
try {
  const email = z.email().parse(process.argv[2]).toLowerCase();
  const secret = randomBytes(21).toString("base64url");
  const rows = await sql(
    "INSERT INTO users(email,password,name,admin) VALUES ($1,$2,'Administración',true) ON CONFLICT DO NOTHING RETURNING id",
    [email, await password(secret)],
  );
  if (!rows.length) {
    console.error("Correo ocupado. Usa una dirección administrativa nueva.");
    process.exitCode = 1;
  } else
    console.log(
      "Cuenta de administración: " +
        email +
        "\nContraseña inicial: " +
        secret +
        "\nCámbiala en Configuración.",
    );
} finally {
  await close();
}
