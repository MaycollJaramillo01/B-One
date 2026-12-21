import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createHash } from "node:crypto";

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
Object.assign(process.env, { NODE_ENV: "test", TEST_DB: "memory", PORT: "0" });
const { server } = await import("../server/index.js");
const { sql, close } = await import("../server/db.js");
const { verify, analyze } = await import("../server/services.js");
const { product } = await import("../server/catalog.js");
if (!server.listening) await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
test.after(async () => {
  server.close();
  await close();
});
function account() {
  let cookie = "";
  return async (path, body, expected = 200) => {
    const res = await fetch(origin + "/api/" + path, {
      method: body ? "POST" : "GET",
      headers: { cookie, "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.headers.has("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    const data = res.headers.get("content-type")?.includes("pdf")
      ? Buffer.from(await res.arrayBuffer())
      : await res.json();
    assert.equal(res.status, expected, path + " " + (data.error || ""));
    return data;
  };
}
test("Permisos, validación, perfil, pagos, cinco diagnósticos, PDF y suspensión", async () => {
  const a = account(),
    b = account(),
    manager = account();
  const creds = {
    email: "a@example.test",
    name: "Persona A",
    password: "123Prueba!abc",
    consent: true,
  };
  assert.equal((await a("questions/dna")).length, 6);
  await a("questions/esg", null, 403);
  await a("reports", { answers: [] }, 401);
  await a("register", { ...creds, consent: false }, 400);
  await a("register", { ...creds, admin: true });
  await a("admin", null, 403);
  await b("register", { ...creds, email: "b@example.test" });
  await manager("register", { ...creds, email: "c@example.test" });
  await sql("UPDATE users SET admin=true WHERE email='c@example.test'");
  const profile = {
    company: "Demo",
    sector: "Pruebas",
    employees: 10,
    year: 2001,
    country: "Colombia",
    city: "Cali",
    areas: "",
    role: "",
    goals: "",
    processes: "",
  };
  await a("profile", profile);
  assert.deepEqual((await a("state")).user.profile, profile);
  assert.deepEqual((await b("state")).user.profile, {});
  await a("reports", { product: "dna", answers: [1, 2] }, 400);
  const report = await a("reports", {
    product: "dna",
    answers: [4, 4, 4, 4, 4, 4],
  });
  assert.equal(
    (await a("reports", { product: "dna", answers: [1, 1, 1, 1, 1, 1] })).id,
    report.id,
  );
  await b("pdf/" + report.id, null, 404);
  await b("plan", { report: report.id, done: [0] }, 404);
  assert.equal(
    (await manager("pdf/" + report.id)).subarray(0, 4).toString(),
    "%PDF",
  );
  const paid = (await a("state")).catalog.filter((p) => p.price > 0);
  const order = {
    items: paid.map((p) => p.id),
    amount: paid.reduce((s, p) => s + p.price, 0),
  };
  await a("orders", { ...order, amount: 1 }, 409);
  const denied = await a("orders", order);
  await a("simulate", { order: denied.id, status: "DECLINED" });
  await a("questions/ai", null, 403);
  const pending = await a("orders", order);
  const confirm = { order: pending.id, status: "APPROVED" };
  await b("simulate", confirm, 409);
  await a("simulate", confirm);
  await a("simulate", confirm, 409);
  await a("orders", order, 409);
  for (const p of paid) {
    const qs = await a("questions/" + p.id);
    assert.equal(qs.length, p.count);
    await a("reports", { product: p.id, answers: qs.map(() => 2) });
    await b("questions/" + p.id, null, 403);
  }
  const reports = (await a("state")).reports;
  assert.equal(reports.length, 6);
  assert.ok(
    reports.every(
      (x) =>
        x.result.actions.length === 3 &&
        x.result.score === (x.product === "dna" ? 100 : 50),
    ),
  );
  await a("contact", { ...creds, body: "Mi consulta de prueba" });
  const data = await manager("admin");
  assert.equal(data.messages.length, 1);
  assert.equal(data.orders.length, 2);
  assert.equal(data.reports.length, 6);
  assert.ok(data.clients.every((x) => !x.password));
  await manager("admin/access", { id: (await a("state")).user.id });
  await a("pdf/" + report.id, null, 401);
  await a("login", creds, 401);
});
test("Validación del evento firmado y rechazo de datos modificados", async () => {
  const secret = "test_events_dummy";
  const checksum = createHash("sha256")
    .update("tx55APPROVED12345" + secret)
    .digest("hex");
  const event = {
    data: { transaction: { id: "tx55", status: "APPROVED" } },
    timestamp: 12345,
    signature: {
      properties: ["transaction.id", "transaction.status"],
      checksum,
    },
  };
  assert.equal(verify(event, secret), true);
  event.data.transaction.id = "otro";
  assert.equal(verify(event, secret), false);
  await account()("wompi", event, 401);
});
test("Respuesta de IA simulada y alternativa ante error", async () => {
  const orig = global.fetch;
  try {
    process.env.OPENAI_API_KEY = "mock";
    const narrative = {
      summary: "Hay puntos importantes para trabajar en el equipo.",
      findings: ["Uno", "Dos"],
      actions: ["A", "B", "C"],
    };
    global.fetch = async () =>
      Response.json({
        choices: [{ message: { content: JSON.stringify(narrative) } }],
      });
    const p = product("ai"),
      answers = Array(12).fill(3);
    const result = await analyze(p, answers);
    assert.equal(result.source, "Análisis asistido por IA");
    assert.equal(result.score, 75);
    global.fetch = async () => Response.json({ choices: [] });
    assert.equal(
      (await analyze(p, answers)).source,
      "Evaluación por criterios",
    );
  } finally {
    global.fetch = orig;
    delete process.env.OPENAI_API_KEY;
  }
});
test("Integración SMTP local, checkout firmado y consulta simulada de Wompi", async () => {
  const { SMTPServer } = await import("smtp-server");
  const { parse } = await import("yaml");
  const { readFileSync } = await import("node:fs");
  const config = parse(readFileSync("compose.yaml", "utf8"));
  assert.equal(config.services.app.environment.NODE_ENV, "production");
  assert.equal(config.services.db.ports, undefined);
  let message = "";
  const smtp = new SMTPServer({
    closeTimeout: 300,
    disableReverseLookup: true,
    authOptional: true,
    disabledCommands: ["STARTTLS"],
    onData(stream, session, cb) {
      stream.on("data", (buf) => (message += buf));
      stream.on("end", () => cb());
    },
  });
  smtp.listen(0, "127.0.0.1");
  await once(smtp.server, "listening");
  const orig = global.fetch;
  try {
    Object.assign(process.env, {
      SMTP_URL: "smtp://127.0.0.1:" + smtp.server.address().port,
      MAIL_FROM: "sender@example.test",
      WOMPI_PUBLIC_KEY: "pub_test_x",
      WOMPI_INTEGRITY: "test_integrity_x",
      WOMPI_EVENTS: "test_events_x",
    });
    const { mail, checkout, reconcile } =
      await import("../server/services.js?integrations");
    assert.ok(await mail("receiver@example.test", "Consulta", "Mensaje local"));
    assert.match(message, /Mensaje local/);
    const [row] = await sql(
      "INSERT INTO purchases(owner,items,amount,provider) SELECT id,'[\"esg\"]',159000,'sandbox' FROM users WHERE email='b@example.test' RETURNING *",
    );
    const url = new URL(checkout(row, origin));
    assert.equal(url.searchParams.get("amount-in-cents"), "15900000");
    assert.equal(
      url.searchParams.get("signature:integrity"),
      createHash("sha256")
        .update(row.id + "15900000COPtest_integrity_x")
        .digest("hex"),
    );
    let amount = 1;
    global.fetch = async (url) => {
      assert.equal(url, "https://sandbox.wompi.co/v1/transactions/tx-56");
      return Response.json({
        data: {
          amount_in_cents: amount,
          currency: "COP",
          id: "tx-56",
          reference: row.id,
          status: "APPROVED",
        },
      });
    };
    await assert.rejects(reconcile("tx-56"), /no coincide/);
    amount = 15900000;
    assert.equal((await reconcile("tx-56")).status, "APPROVED");
    assert.equal((await reconcile("tx-56")).status, "APPROVED");
  } finally {
    global.fetch = orig;
    await new Promise((resolve) => smtp.close(resolve));
  }
});
test("Editor, versiones, ponderación, IA y atención de casos", async () => {
  const admin = account(),
    client = account(),
    stranger = account();
  await admin("login", { email: "c@example.test", password: "123Prueba!abc" });
  await client("login", { email: "b@example.test", password: "123Prueba!abc" });
  await stranger("register", {
    name: "Otra empresa",
    email: "other@example.test",
    password: "Este-es-mi-test",
    consent: true,
  });
  await client("admin/tests", null, 403);
  await client("admin/propose", { goal: "Cultura empresarial", count: 4 }, 403);
  const draft = await admin("admin/propose", {
    goal: "liderazgo y comunicación del equipo",
    count: 2,
  });
  assert.equal(draft.items.length, 2);
  draft.items[0].weight = 3;
  draft.items[0].choices[0].points = 10;
  const { id } = await admin("admin/tests", { test: draft, mode: "draft" });
  await client("questions/" + id, null, 404);
  const published = { ...draft, id, revision: 1 };
  await admin("admin/tests", { test: published, mode: "publish" });
  await admin("admin/tests", { test: published, mode: "publish" }, 409);
  await client("reports", { product: id, revision: 1, answers: [0, 4] }, 409);
  await client("reports", { product: id, revision: 2, answers: [7, 4] }, 400);
  const { id: report } = await client("reports", {
    product: id,
    revision: 2,
    answers: [0, 4],
    score: 99,
  });
  const get = async () =>
    (await client("state")).reports.find((r) => r.id === report);
  const initial = await get();
  assert.equal(initial.result.score, 33);
  assert.equal(initial.timeline.length, 1);
  assert.ok(initial.timeline[0].engine.includes("MiniLM"));
  const update = {
    progress: 30,
    note: "Tenemos un bloqueo y necesitamos apoyo",
    help: true,
  };
  await stranger("followup", { report, version: 1, update }, 404);
  await client("followup", { report, version: 1, update });
  assert.equal((await get()).timeline.at(-1).review, true);
  await client("followup", { report, version: 2, update }, 409);
  const reply = "Revisemos la distribución de responsabilidades.";
  await client("admin/respond", { report, version: 2, reply }, 403);
  await admin("admin/respond", { report, version: 2, reply });
  assert.equal((await get()).timeline.at(-1).reply, reply);
  await client("plan", { report, done: [0, 1, 2] });
  const end = await client("followup", {
    report,
    version: 2,
    update: {
      note: "La meta se cumplió, el resultado está comprobado y el proceso funciona de forma estable.",
      progress: 100,
      help: false,
    },
  });
  assert.equal(end.closed, true);
  assert.equal((await get()).result.score, 33);
  await admin("admin/tests", {
    mode: "archive",
    test: { ...published, revision: 2 },
  });
  await stranger("questions/" + id, null, 404);
  assert.equal((await get()).result.score, 33);
});
test("Borrador original con respuesta estructurada simulada", async () => {
  const { propose } = await import("../server/definitions.js");
  const orig = global.fetch;
  try {
    process.env.OPENAI_API_KEY = "mock";
    global.fetch = async (url, req) => {
      const payload = JSON.parse(req.body);
      assert.equal(
        payload.response_format.json_schema.name,
        "test_organizacional",
      );
      const content = JSON.stringify({
        name: "Cobertura",
        description: "Cobertura del servicio",
        items: [
          {
            text: "Atendemos todas las solicitudes.",
            area: "Servicio",
            action: "Revisa las solicitudes abiertas.",
            weight: 4,
          },
        ],
      });
      return Response.json({ choices: [{ message: { content } }] });
    };
    const fresh = await propose({
      goal: "Atención y servicio",
      count: 1,
      original: true,
    });
    assert.equal(fresh.items[0].weight, 4);
    assert.equal(fresh.items[0].choices[4].points, 100);
  } finally {
    global.fetch = orig;
    delete process.env.OPENAI_API_KEY;
  }
});
test("Biblioteca, reintentos, certificado y verificación con datos mínimos", async () => {
  const { library } = await import("../server/library.js");
  const { check } = await import("../server/definitions.js");
  const publicApi = account(),
    client = account(),
    other = account();
  const credentials = {
    name: "Carolina León",
    email: "muestra@example.test",
    password: "Solo-para-test-2026",
    consent: true,
  };
  await client("register", credentials);
  await other("register", {
    ...credentials,
    email: "otra-prueba@example.test",
  });
  const state = await publicApi("state");
  assert.equal(library.length, 8);
  assert.equal(state.catalog.filter((t) => t.passMark > 0).length, 4);
  for (const exam of library) {
    check(exam);
    const qs = await publicApi("questions/" + exam.id);
    assert.equal(qs.length, exam.passMark ? 10 : 6);
    assert.equal(qs[0].choices, undefined);
    const correct = exam.items.map((q) =>
      q.choices.findIndex((c) => c.points === 100),
    );
    const best = await analyze(exam, correct);
    assert.equal(best.score, 100);
    assert.ok(state.catalog.some((t) => t.id === exam.id));
  }
  const exam = library.find((t) => t.id === "servicio");
  const answers = exam.items.map((q) =>
    q.choices.findIndex((c) => c.points === 100),
  );
  const submit = {
    product: exam.id,
    answers: answers.map((v, i) => (i < 3 ? (v + 1) % 4 : v)),
  };
  const first = await client("reports", {
    ...submit,
    passed: true,
    score: 100,
  });
  assert.equal((await client("state")).reports[0].result.score, 70);
  await client("certificates/" + first.id, null, 404);
  const second = await client("reports", {
    ...submit,
    answers: answers.map((v, i) => (i < 2 ? (v + 1) % 4 : v)),
    retry: first.id,
  });
  assert.notEqual(second.id, first.id);
  const { reports } = await client("state");
  assert.equal(reports.length, 2);
  assert.equal(reports[0].result.score, 80);
  assert.equal(reports[0].result.passed, true);
  assert.equal(reports[0].attempt, 2);
  assert.equal(
    (await client("reports", { ...submit, retry: second.id })).id,
    second.id,
  );
  const code = reports[0].result.certificate.code;
  const verified = await publicApi("verify/" + code);
  assert.equal(verified.initials, "C. L.");
  assert.deepEqual(Object.keys(verified).sort(), [
    "code",
    "initials",
    "issued",
    "title",
  ]);
  await publicApi("verify/11111111-1111-4111-8111-111111111111", null, 404);
  await other("certificates/" + second.id, null, 404);
  await publicApi("certificates/" + second.id, null, 401);
  const pdf = await client("certificates/" + second.id);
  assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
});
