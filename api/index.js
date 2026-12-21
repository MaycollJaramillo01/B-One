import { app } from "../server/index.js";

// Vercel puede entregar la URL original o la del destino de la reescritura.
export default function handler(req, res) {
  const url = new URL(req.url, "https://internal.invalid");
  if (["/api", "/api/", "/api/index"].includes(url.pathname)) {
    const path = url.searchParams.get("__path") || "";
    if (!/^[a-zA-Z0-9_/-]+$/.test(path))
      return res.status(404).json({ error: "Ruta no disponible." });
    req.url = path === "health" ? "/health" : "/api/" + path;
  }
  return app(req, res);
}
