import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import {
  sql,
  one,
  password,
  hash,
  env,
  prod,
  origin,
  local,
  preview,
} from "./db.js";
import {
  current,
  definitions,
  storefront,
  save,
  propose,
} from "./definitions.js";
import { decide } from "./engine.js";
import {
  verify,
  checkout,
  gateway,
  reconcile,
  mail,
  analyze,
  fail,
} from "./services.js";
import { render } from "./pdf.js";
import { assess, certificateRoutes } from "./certificates.js";

export const app = express();
if (!prod && env.DATABASE_URL && env.TEST_DB === "memory")
  throw Error("No uses DATABASE_URL en la prueba temporal");
if (prod) app.set("trust proxy", 1);
app.use(
  helmet({
    strictTransportSecurity: prod ? undefined : false,
    contentSecurityPolicy: {
      directives: { "upgrade-insecure-requests": prod ? [] : null },
    },
  }),
  express.json({ limit: "192kb" }),
  cookieParser(),
);
const limit = (max) =>
  rateLimit({
    windowMs: 15 * 60000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Demasiados intentos. Vuelve en unos minutos." },
  });
app.get("/health", async (req, res) => {
  await one("SELECT 1");
  res.json({ ok: true });
});
app.post("/api/wompi", async (req, res) => {
  if (!verify(req.body)) fail(401, "Firma inválida.");
  if (req.body.event === "transaction.updated")
    await reconcile(req.body.data.transaction.id);
  res.sendStatus(200);
});
app.use("/api", limit(400), async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    req.method !== "GET" &&
    (!req.is("application/json") ||
      (req.headers.origin &&
        req.headers.origin !== origin &&
        !(preview && req.headers.origin === "https://" + req.headers.host) &&
        !(
          !prod &&
          req.headers.origin === origin.replace("127.0.0.1", "localhost")
        )))
  )
    fail(403, "Origen no permitido.");
  if (req.cookies.sid)
    req.user = await one(
      "SELECT u.id,name,email,admin,profile FROM sessions s JOIN users u ON u.id=s.owner WHERE token=$1 AND expires>now() AND active",
      [hash(req.cookies.sid)],
    );
  next();
});
const auth = (req, res, next) =>
  req.user ? next() : fail(401, "Inicia sesión para continuar.");
const admin = (req, res, next) =>
  req.user?.admin ? next() : fail(403, "Acceso restringido.");
const id = z.uuid();
const email = z.email().max(250).toLowerCase();
const name = z.string().trim().min(2).max(90);
const credentials = z.object({ email, password: z.string().min(10).max(128) });
const authLimit = limit(18);
const userData = async (user) => {
  if (!user) return { user: null, orders: [], reports: [] };
  const orders = await sql(
    "SELECT * FROM purchases WHERE owner=$1 ORDER BY created DESC",
    [user.id],
  );
  const reports = await sql(
    "SELECT id,product,result,done,timeline,created,attempt FROM reports WHERE owner=$1 ORDER BY created DESC,attempt DESC",
    [user.id],
  );
  return { user, orders, reports };
};
app.get("/api/state", async (req, res) => {
  const data = await userData(req.user);
  res.json({
    ...data,
    catalog: await storefront(data),
    gateway,
    local,
    canGenerate: !!(req.user?.admin && env.OPENAI_API_KEY),
  });
});
async function login(res, user) {
  const token = randomBytes(32).toString("hex");
  await sql("INSERT INTO sessions VALUES ($1,$2,now()+interval '7 days')", [
    hash(token),
    user.id,
  ]);
  res.cookie("sid", token, {
    secure: prod,
    httpOnly: true,
    sameSite: "lax",
    maxAge: 604800000,
  });
  res.json({ ok: true });
}
app.post("/api/register", authLimit, async (req, res) => {
  const data = credentials
    .extend({ name, consent: z.literal(true) })
    .parse(req.body);
  const user = await one(
    "INSERT INTO users (email,name,password) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id",
    [data.email, data.name, await password(data.password)],
  );
  if (!user) fail(409, "Ese correo ya está registrado. Inicia sesión.");
  await login(res, user);
});
app.post("/api/login", authLimit, async (req, res) => {
  const data = credentials.parse(req.body);
  const u = await one("SELECT id,password,active FROM users WHERE email=$1", [
    data.email,
  ]);
  const valid = await password(data.password, u?.password);
  if (!u?.active || !valid)
    fail(401, "Correo o contraseña incorrectos, o cuenta desactivada.");
  await login(res, u);
});
app.post("/api/password", auth, authLimit, async (req, res) => {
  const { current, replacement } = z
    .object({
      current: z.string().max(128),
      replacement: z.string().min(10).max(128),
    })
    .parse(req.body);
  const u = await one("SELECT password FROM users WHERE id=$1", [req.user.id]);
  if (!(await password(current, u.password)))
    fail(403, "Contraseña actual incorrecta.");
  if (current === replacement) fail(400, "Elige una contraseña diferente.");
  await sql("UPDATE users SET password=$1 WHERE id=$2", [
    await password(replacement),
    req.user.id,
  ]);
  await sql("DELETE FROM sessions WHERE owner=$1 AND token<>$2", [
    req.user.id,
    hash(req.cookies.sid),
  ]);
  res.json({ ok: true });
});
app.post("/api/logout", async (req, res) => {
  if (req.cookies.sid)
    await sql("DELETE FROM sessions WHERE token=$1", [hash(req.cookies.sid)]);
  res.clearCookie("sid").json({ ok: true });
});
app.post("/api/contact", limit(6), async (req, res) => {
  const d = z
    .object({ name, email, body: z.string().trim().min(10).max(2500) })
    .parse(req.body);
  const row = await one(
    "INSERT INTO messages(name,email,body) VALUES($1,$2,$3) RETURNING id",
    [d.name, d.email, d.body],
  );
  const sent = await mail(
    env.CONTACT_TO,
    "Consulta desde B One",
    d.name + " <" + d.email + ">\n\n" + d.body,
    d.email,
  );
  if (sent) await sql("UPDATE messages SET sent=true WHERE id=$1", [row.id]);
  res.json({ sent });
});
app.post("/api/profile", auth, async (req, res) => {
  const field = z.string().trim().max(650);
  const profile = z
    .object({
      company: name,
      sector: name,
      country: name,
      city: name,
      employees: z.coerce.number().int().positive().max(100000000),
      year: z.union([
        z.literal(""),
        z.coerce.number().int().min(1000).max(new Date().getFullYear()),
      ]),
      areas: field,
      processes: field,
      goals: field,
      role: field,
    })
    .parse(req.body);
  await sql("UPDATE users SET profile=$1 WHERE id=$2", [
    JSON.stringify(profile),
    req.user.id,
  ]);
  res.json({ ok: true });
});
const owned = async (owner) =>
  (
    await sql(
      "SELECT items FROM purchases WHERE owner=$1 AND status='APPROVED'",
      [owner],
    )
  ).flatMap((o) => o.items);
async function access(user, key) {
  const purchased = !!user && (await owned(user.id)).includes(key);
  const p = await current(key, purchased);
  if (p.price && !purchased) fail(403, "Necesitas adquirir este diagnóstico.");
  return p;
}
app.get("/api/questions/:key", async (req, res) =>
  res.json(
    (await access(req.user, req.params.key)).items.map((q) => ({
      area: q.area,
      text: q.text,
      options: q.choices.map((c) => c.label),
    })),
  ),
);
app.post("/api/orders", auth, limit(25), async (req, res) => {
  const items = [
    ...new Set(z.array(z.string()).min(1).max(100).parse(req.body.items)),
  ];
  const bought = await owned(req.user.id);
  const pricing = new Map(
    (await definitions())
      .filter((d) => d.live && !d.archived)
      .map((d) => [d.id, d.live.price]),
  );
  if (items.some((k) => !pricing.get(k) || bought.includes(k)))
    fail(
      409,
      "Revisa la selección. Algún diagnóstico ya está disponible o no es válido.",
    );
  if (gateway === "off")
    fail(503, "La pasarela de pago aún no está configurada.");
  const amount = items.reduce((sum, k) => sum + pricing.get(k), 0);
  if (req.body.amount !== amount)
    fail(409, "El total cambió. Actualiza la página.");
  const o = await one(
    "INSERT INTO purchases(owner,items,amount,provider) VALUES($1,$2,$3,$4) RETURNING *",
    [req.user.id, JSON.stringify(items), amount, gateway],
  );
  res.json(gateway === "local" ? o : { url: checkout(o, origin) });
});
if ((local || preview) && gateway === "local")
  app.post("/api/simulate", auth, async (req, res) => {
    const { order, status } = z
      .object({ order: id, status: z.enum(["APPROVED", "DECLINED"]) })
      .parse(req.body);
    const changed = await one(
      "UPDATE purchases SET status=$1 WHERE owner=$2 AND id=$3 AND provider='local' AND status='PENDING' RETURNING id",
      [status, req.user.id, order],
    );
    if (!changed) fail(409, "El pedido no está pendiente.");
    res.json({ status });
  });
app.post("/api/reconcile", auth, async (req, res) =>
  res.json(await reconcile(z.string().parse(req.body.id), req.user.id)),
);
app.post("/api/reports", auth, limit(24), async (req, res) => {
  const p = await access(req.user, req.body.product);
  const answers = z
    .array(z.number().int().min(0).max(7))
    .length(p.items.length)
    .parse(req.body.answers);
  if (p.revision !== (req.body.revision ?? 0))
    fail(
      409,
      "Se publicó una nueva versión. Recarga la página para responder el test actualizado.",
    );
  const params = [req.user.id, p.id];
  const previous = await one(
    "SELECT id,attempt,result FROM reports WHERE owner=$1 AND product=$2 ORDER BY attempt DESC LIMIT 1",
    params,
  );
  if (
    previous &&
    (!p.passMark ||
      previous.result.passed !== false ||
      previous.id !== req.body.retry)
  )
    return res.json({ id: previous.id });
  const attempt = (previous?.attempt || 0) + 1;
  const result = await analyze(p, answers);
  assess(p, result, req.user, attempt);
  const initial = await decide(result, req.user.profile);
  const record = await one(
    "INSERT INTO reports(owner,product,answers,result,timeline,attempt) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(owner,product,attempt) DO NOTHING RETURNING id",
    [
      ...params,
      JSON.stringify(answers),
      JSON.stringify(result),
      JSON.stringify([initial]),
      attempt,
    ],
  );
  if (record)
    void mail(
      req.user.email,
      "Tu reporte está listo",
      "Consulta tu resultado en el portal de B One. " + origin + "/#reportes",
    );
  res.json(
    record ||
      (await one(
        "SELECT id,attempt,result FROM reports WHERE owner=$1 AND product=$2 ORDER BY attempt DESC LIMIT 1",
        params,
      )),
  );
});
app.post("/api/plan", auth, async (req, res) => {
  const { report, done } = z
    .object({
      report: id,
      done: z.array(z.number().int().min(0).max(2)).max(3),
    })
    .parse(req.body);
  const row = await one(
    "UPDATE reports SET done=$1 WHERE owner=$2 AND id=$3 RETURNING id",
    [JSON.stringify([...new Set(done)]), req.user.id, report],
  );
  if (!row) fail(404, "Reporte no encontrado.");
  res.json(row);
});
certificateRoutes(app, auth, limit);
app.get("/api/pdf/:id", auth, async (req, res) => {
  const row = await one(
    "SELECT * FROM reports WHERE id=$1 AND (owner=$2 OR $3::boolean)",
    [id.parse(req.params.id), req.user.id, req.user.admin],
  );
  if (!row) fail(404, "Reporte no encontrado.");
  render(res, row);
});
app.get("/api/admin", admin, async (req, res) =>
  res.json({
    clients: await sql(
      "SELECT id,name,email,profile,active,admin,created FROM users ORDER BY created DESC",
    ),
    orders: await sql("SELECT * FROM purchases ORDER BY created DESC"),
    reports: await sql(
      "SELECT id,owner,result,done,timeline,created FROM reports ORDER BY created DESC",
    ),
    messages: await sql("SELECT * FROM messages ORDER BY created DESC"),
  }),
);
app.get("/api/admin/tests", admin, async (req, res) =>
  res.json(await definitions()),
);
app.post("/api/admin/tests", admin, async (req, res) =>
  res.json(await save(req.body)),
);
app.post("/api/admin/propose", admin, limit(30), async (req, res) =>
  res.json(await propose(req.body)),
);
app.post("/api/followup", auth, limit(50), async (req, res) => {
  const { report, version, update } = z
    .object({
      report: id,
      version: z.number().int().min(0),
      update: z
        .object({
          note: z.string().trim().min(5).max(500),
          progress: z.number().int().min(0).max(100),
          help: z.boolean(),
        })
        .optional(),
    })
    .parse(req.body);
  const record = await one(
    "SELECT result,done,timeline FROM reports WHERE owner=$1 AND id=$2",
    [req.user.id, report],
  );
  if (!record) fail(404, "Reporte no encontrado.");
  if (record.timeline.length !== version)
    fail(409, "El seguimiento cambió. Actualiza la página.");
  if (record.timeline.at(-1)?.review)
    fail(
      409,
      "Tu caso está pendiente de revisión. Actualiza la página para ver si hay una respuesta.",
    );
  if (!update && version > 0) fail(400, "Completa tu avance.");
  const entry = await decide(
    record.result,
    req.user.profile,
    update,
    record.done,
  );
  const ok = await one(
    "UPDATE reports SET timeline=timeline||$1::jsonb WHERE owner=$2 AND id=$3 AND jsonb_array_length(timeline)=$4 RETURNING id",
    [JSON.stringify([entry]), req.user.id, report, version],
  );
  if (!ok) fail(409, "Hay una actualización más reciente.");
  res.json(entry);
});
app.post("/api/admin/respond", admin, async (req, res) => {
  const { report, version, reply } = z
    .object({
      report: id,
      version: z.number().int().positive(),
      reply: z.string().trim().min(5).max(500),
    })
    .parse(req.body);
  const ok = await one(
    `UPDATE reports SET timeline=jsonb_set(timeline,'{-1}',(timeline->-1)||$1::jsonb) WHERE id=$2 AND jsonb_array_length(timeline)=$3 AND timeline->-1->>'review'='true' RETURNING id`,
    [
      JSON.stringify({
        reply,
        review: false,
        replied: new Date().toISOString(),
      }),
      report,
      version,
    ],
  );
  if (!ok) fail(409, "Este caso ya cambió. Recarga el panel.");
  res.json(ok);
});
app.post("/api/admin/access", admin, async (req, res) => {
  const row = await one(
    "UPDATE users SET active=NOT active WHERE id=$1 AND NOT admin RETURNING id,active",
    [id.parse(req.body.id)],
  );
  if (!row) fail(403, "Operación no permitida.");
  if (!row.active) await sql("DELETE FROM sessions WHERE owner=$1", [row.id]);
  res.json(row);
});
app.use("/api", (req, res) =>
  res.status(404).json({ error: "Ruta no disponible." }),
);
app.use(express.static("dist"));
app.get("/pago", (req, res) => res.sendFile("index.html", { root: "dist" }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof z.ZodError || err.status === 400)
    return res.status(400).json({
      error: "Revisa los campos y completa todos los datos obligatorios.",
    });
  if (!err.http) console.error(err.name, err.code);
  res.status(err.http || 500).json({
    error: err.http
      ? err.message
      : "No se pudo completar la operación. Inténtalo de nuevo.",
  });
});
export const server =
  env.VERCEL === "1"
    ? null
    : app.listen(Number(env.PORT || 4317), prod ? "0.0.0.0" : "127.0.0.1", () =>
        console.log("B One", origin, gateway),
      );
