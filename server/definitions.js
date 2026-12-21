import { z } from "zod";
import { randomUUID } from "node:crypto";
import { sql, env, one } from "./db.js";
import { generate } from "./generate.js";
import { catalog, questions, scale } from "./catalog.js";
import { rank } from "./engine.js";
import { fail } from "./services.js";

export const asTest = (p) =>
  p.items
    ? p
    : {
        id: p.id,
        name: p.name,
        category: p.category,
        description: p.description,
        minutes: p.minutes,
        price: p.price,
        revision: 0,
        items: questions(p).map((q) => ({
          ...q,
          weight: 1,
          action: p.dimensions.find((d) => d[0] === q.area)[2],
          choices: scale.map((label, i) => ({ label, points: i * 25 })),
        })),
      };
import { library } from "./library.js";
const defaults = [...catalog.map(asTest), ...library];
const str = (n, min = 2) => z.string().trim().min(min).max(n);
const choice = z.object({
  label: str(100, 1),
  points: z.number().int().min(0).max(100),
});
const item = z.object({
  area: str(38),
  text: str(300, 5),
  action: str(200, 5),
  weight: z.number().int().min(1).max(10),
  choices: z.array(choice).min(2).max(8),
});
const model = z.object({
  id: str(45).optional(),
  revision: z.number().int().nonnegative().default(0),
  name: str(60, 3),
  description: str(200, 5),
  price: z.number().int().min(0).max(10000000),
  category: str(30),
  minutes: z.number().int().min(1).max(180),
  passMark: z.number().int().min(0).max(100).default(0),
  items: z.array(item).min(1).max(40),
});
export function check(raw) {
  const d = model.safeParse(raw);
  if (!d.success)
    fail(
      400,
      "Revisa el nombre, la descripción y los campos de cada pregunta. Las puntuaciones van de 0 a 100 y el peso de 1 a 10.",
    );
  const t = d.data;
  if (
    t.passMark &&
    t.items.some(
      (q) =>
        q.choices.filter((c) => c.points === 100).length !== 1 ||
        q.choices.some((c) => ![0, 100].includes(c.points)),
    )
  )
    fail(
      400,
      "Cada pregunta con certificado debe tener una respuesta de 100 puntos y las demás de 0.",
    );
  if (t.passMark && t.id === "dna")
    fail(
      400,
      "Conserva el diagnóstico inicial como test general. Puedes duplicarlo para crear un examen.",
    );
  if (new Set(t.items.map((q) => q.area)).size > 7)
    fail(400, "Usa hasta siete dimensiones por test.");
  if (new Set(t.items.map((q) => q.text.toLowerCase())).size < t.items.length)
    fail(400, "Hay preguntas repetidas.");
  for (const [i, q] of t.items.entries()) {
    if (
      new Set(q.choices.map((c) => c.label.toLowerCase())).size !==
        q.choices.length ||
      new Set(q.choices.map((c) => c.points)).size < 2
    )
      fail(
        400,
        "Pregunta " +
          (i + 1) +
          ". Usa respuestas diferentes y al menos dos puntuaciones distintas.",
      );
  }
  return t;
}
export async function definitions() {
  const rows = await sql("SELECT * FROM definitions ORDER BY created");
  const all = new Map(
    defaults.map((d) => [
      d.id,
      { id: d.id, live: d, draft: null, revision: 0, archived: false },
    ]),
  );
  for (const row of rows) all.set(row.id, row);
  return [...all.values()];
}
export async function storefront(userData) {
  const purchased = userData.orders.flatMap((o) => o.items);
  return (await definitions())
    .filter(
      (d) =>
        d.live &&
        (!d.archived ||
          purchased.includes(d.id) ||
          userData.reports.some((r) => r.product === d.id)),
    )
    .map(({ live, archived }) => {
      const { items, ...info } = live;
      return { ...info, count: items.length, archived };
    });
}
export async function current(key, allowArchived = false) {
  const d = (await definitions()).find((d) => d.id === key);
  if (!d?.live || (d.archived && !allowArchived))
    fail(404, "Este test no está publicado.");
  return d.live;
}
export async function save({ test, mode }) {
  const t = check(test);
  const rows = await definitions();
  const old = rows.find((r) => r.id === t.id);
  if (t.id && !old) fail(404, "Test no encontrado.");
  if (!["publish", "draft", "archive", "restore"].includes(mode))
    fail(400, "Acción inválida.");
  if (t.revision !== (old?.revision || 0))
    fail(409, "Hay una versión más reciente. Vuelve a abrir el editor.");
  if (old?.live && !!old.live.price !== !!t.price)
    fail(409, "Para cambiar entre gratuito y de pago, duplica el test.");
  if (mode === "archive" && t.id === "dna")
    fail(400, "El test inicial debe seguir disponible.");
  if (["archive", "restore"].includes(mode) && !old?.live)
    fail(400, "Guarda y publica el test primero.");
  t.id ??= randomUUID();
  t.revision++;
  const live = mode === "publish" ? t : old?.live || null;
  const draft =
    mode === "draft" ? t : mode === "publish" ? null : old?.draft || null;
  const archived = mode === "archive" || (mode === "draft" && !!old?.archived);
  const result = await one(
    `INSERT INTO definitions(id,live,draft,revision,archived) VALUES($1,$2,$3,$4,$5)
 ON CONFLICT(id) DO UPDATE SET live=excluded.live,draft=excluded.draft,revision=excluded.revision,archived=excluded.archived
 WHERE definitions.revision=excluded.revision-1 RETURNING id`,
    [
      t.id,
      live ? JSON.stringify(live) : null,
      draft ? JSON.stringify(draft) : null,
      t.revision,
      archived,
    ],
  );
  if (!result)
    fail(409, "Se modificó el test en otra sesión. Vuelve a abrirlo.");
  return result;
}
export async function propose(body) {
  const { goal, count } = z
    .object({ goal: str(180, 5), count: z.number().int().min(1).max(12) })
    .parse(body);
  if (body.original) {
    if (!env.OPENAI_API_KEY)
      fail(503, "Falta configurar el proveedor de generación.");
    try {
      const generated = await generate(goal, count);
      return check({
        ...generated,
        category: "Personalizado",
        price: 0,
        minutes: Math.max(1, Math.ceil(count * 0.8)),
        items: generated.items.map((item) => ({
          ...item,
          choices: scale.map((label, i) => ({ label, points: i * 25 })),
        })),
      });
    } catch {
      fail(
        502,
        "El proveedor no devolvió un test válido. Prueba la selección local o ajusta el objetivo.",
      );
    }
  }
  const bank = defaults.filter((t) => !t.passMark).flatMap((t) => t.items);
  const relevance = await rank(
    goal,
    bank.map((q) => q.area + ". " + q.text),
    true,
  );
  const ranked = bank
    .map((q, i) => ({ q, fit: relevance[i] }))
    .sort((a, b) => b.fit - a.fit);
  const items = [],
    used = new Set();
  for (const { q } of ranked) {
    if (used.size === 7 && !used.has(q.area)) continue;
    used.add(q.area);
    items.push(q);
    if (items.length === count) break;
  }
  // Si los temas mejor clasificados son de una sola pregunta, elige pares.
  if (items.length < count) {
    const pairs = ranked.filter(
      ({ q }) => bank.filter((x) => x.area === q.area).length > 1,
    );
    const areas = [...new Set(pairs.map(({ q }) => q.area))].slice(0, 6);
    items.splice(
      0,
      items.length,
      ...pairs
        .filter(({ q }) => areas.includes(q.area))
        .slice(0, count)
        .map((x) => x.q),
    );
  }
  return {
    name: goal.slice(0, 60),
    description: goal,
    price: 0,
    category: "Personalizado",
    minutes: Math.max(1, Math.ceil(count * 0.8)),
    revision: 0,
    items,
  };
}
