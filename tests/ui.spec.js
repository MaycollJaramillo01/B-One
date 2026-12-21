import { test, expect } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
test.use({ channel: "chrome" });
test("Recorrido de una organización", async ({ page: p }) => {
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const btn = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const fill = (name, value) => p.locator('[name="' + name + '"]').fill(value);
  const screen = async (name) => {
    await p.screenshot({
      path: "test-results/" + name + ".png",
      fullPage: true,
    });
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  };
  const quiz = async (count) => {
    for (let i = 0; i < count; i++) {
      await expect(
        p.getByText("Pregunta " + (i + 1) + " de " + count, { exact: true }),
      ).toBeVisible();
      await p
        .getByText(["Siempre", "Casi siempre", "A veces"][i % 3], {
          exact: true,
        })
        .click();
      if (!i) await screen("test" + count);
      await btn(i === count - 1 ? "Finalizar" : "Siguiente");
    }
  };
  mkdirSync("test-results", { recursive: true });
  const email = "prueba" + Date.now() + "@example.test";
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("http://127.0.0.1:4321");
  await expect(p.getByText("Tu selección", { exact: false })).toBeVisible();
  await screen("movil");
  await p.setViewportSize({ width: 1440, height: 1000 });
  await screen("escritorio");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.getByRole("searchbox").fill("inexistente");
  await btn("Restablecer filtros");
  await p.locator(".mobile-cart .btn").click();
  await quiz(6);
  await fill("name", "Andrea Torres");
  await fill("email", email);
  await fill("password", "Clave-Para-Pruebas-345");
  await p.getByRole("checkbox").check();
  await btn("Crear cuenta");
  await expect(p.getByText("Diagnóstico completado")).toBeVisible({
    timeout: 20000,
  });
  await screen("resultado");
  await btn("Ver plan de evolución");
  await p.getByRole("checkbox").first().click();
  await expect(p.getByRole("checkbox").first()).toBeChecked();
  await expect(p.getByText("1 de 3")).toBeVisible();
  await p.setViewportSize({ width: 1366, height: 880 });
  await btn("Mi organización");
  for (const [k, v] of Object.entries({
    company: "Andina Demo",
    sector: "Café",
    city: "Medellín",
    employees: "135",
    year: "2001",
    role: "Gerente",
  }))
    await fill(k, v);
  await screen("perfil");
  for (let i = 0; i < 4; i++) await btn("Siguiente");
  await btn("Guardar perfil");
  await expect(p.getByText("Perfil actualizado.")).toBeVisible();
  await btn("Inicio");
  await btn("Seleccionar AI Readiness Assessment");
  await btn("Revisar compra");
  await btn("Simular compra");
  await btn("Rechazar pago");
  await expect(p.getByText(/Pago rechazado/)).toBeVisible();
  await btn("Simular compra");
  await btn("Aprobar pago");
  await btn("Evaluar");
  await quiz(12);
  await expect(p.getByText("Diagnóstico completado")).toBeVisible({
    timeout: 20000,
  });
  await screen("informe");
  const pdf = await p.request.get(
    "http://127.0.0.1:4321" +
      (await p.getByText("Descargar PDF").getAttribute("href")),
  );
  expect(pdf.status()).toBe(200);
  writeFileSync("test-results/reporte.pdf", await pdf.body());
  await btn("Ayuda y contacto");
  await fill("body", "Prueba de contacto local.");
  await btn("Enviar mensaje");
  await expect(p.getByText(/Consulta guardada/)).toBeVisible();
  await btn("Configuración");
  await btn("Cerrar sesión");
  await btn("Iniciar sesión");
  await fill("email", email);
  await fill("password", "Clave-Para-Pruebas-345");
  await p.locator("form .btn").click();
  await btn("Mis reportes");
  await expect(p.getByText("Descargar PDF")).toHaveCount(2);
  await btn("Configuración");
  await btn("Cerrar sesión");
  await btn("Iniciar sesión");
  await fill("email", "testing@example.test");
  await fill("password", "Solo-para-pruebas-4321");
  await p.locator("form .btn").click();
  await btn("Administración");
  await expect(p.getByText("Compras (2)")).toBeVisible();
  await p.locator("summary").filter({ hasText: email }).click();
  await expect(p.getByText("Andina Demo")).toBeVisible();
  await screen("admin");
  await btn("Consultas (1)");
  await p.locator("summary").click();
  await expect(p.getByText("Prueba de contacto local.")).toBeVisible();
  expect(errors).toEqual([]);
});
test("Diseñar y publicar un test con IA, puntuar y atender una solicitud", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  const btn = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const snap = async (name) => {
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.screenshot({
      path: "test-results/" + name + ".png",
      fullPage: true,
      animations: "disabled",
    });
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  };
  await p.goto("http://127.0.0.1:4321");
  await btn("Iniciar sesión");
  await p.locator("[name=email]").fill("testing@example.test");
  await p.locator("[name=password]").fill("Solo-para-pruebas-4321");
  await p.locator("form .btn").click();
  await btn("Crear tests");
  await p.getByLabel("Objetivo del test").fill("Gestión de tiempos y entregas");
  await p.getByLabel("Preguntas", { exact: true }).fill("2");
  await btn("Generar borrador");
  await expect(p.getByText("Nuevo test")).toBeVisible({ timeout: 30000 });
  await p.getByLabel("Puntos 1", { exact: true }).fill("10");
  await p.getByLabel("Peso (1 a 10)").fill("3");
  await snap("editor");
  await p.setViewportSize({ width: 375, height: 820 });
  await snap("editor-movil");
  await btn("Vista previa");
  await p.locator("dialog").getByText("Nunca · 10 pts").click();
  await p
    .locator("dialog")
    .getByText("Siempre · 100 pts", { exact: true })
    .last()
    .click();
  await expect(p.getByText("Resultado de prueba · 33/100")).toBeVisible();
  await btn("Cerrar");
  await btn("Guardar borrador");
  const entry = p
    .locator(".entry")
    .filter({ hasText: "Gestión de tiempos y entregas" });
  await entry.getByText("Editar").click();
  await btn("Publicar test");
  await expect(p.getByText("Test publicado en el catálogo.")).toBeVisible();
  await p.setViewportSize({ width: 1400, height: 920 });
  await snap("biblioteca");
  await btn("Inicio");
  await p
    .locator(".card")
    .filter({ hasText: "Gestión de tiempos y entregas" })
    .getByText("Ver más")
    .click();
  await btn("Empezar ahora");
  await p.getByText("Nunca", { exact: true }).click();
  await btn("Siguiente");
  await p.getByText("Siempre", { exact: true }).click();
  await btn("Finalizar");
  await expect(p.getByText("Diagnóstico completado")).toBeVisible({
    timeout: 15000,
  });
  await p.getByText("Ver cómo se calculó el resultado").click();
  await expect(p.getByText(/≈ 33\/100/)).toBeVisible();
  await btn("Registrar avance");
  await p.locator("[name=progress]").fill("15");
  await p.locator("[name=note]").fill("Se retrasó el pedido y necesito apoyo.");
  await btn("Analizar avance");
  await expect(p.getByText(/Tu solicitud está pendiente/)).toBeVisible();
  await btn("Administración");
  await btn("Casos pendientes (1)");
  await p.locator("summary").first().click();
  await p
    .getByLabel("Respuesta al cliente")
    .fill("Revisemos las entregas de esta semana.");
  await btn("Responder al caso");
  await expect(p.getByText("Casos pendientes (0)")).toBeVisible();
  await btn("Planes de evolución");
  await expect(
    p.getByText("Revisemos las entregas de esta semana.").first(),
  ).toBeVisible();
  await snap("seguimiento");
});
test("Editor manual desde móvil y acceso a un test nuevo", async ({
  page: p,
}) => {
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("http://127.0.0.1:4321/#tests");
  await p.locator("[name=email]").fill("testing@example.test");
  await p.locator("[name=password]").fill("Solo-para-pruebas-4321");
  await p.locator("form .btn").click();
  await click("Crear test");
  await p.getByLabel("Nombre del test").fill("Entregas puntuales");
  await p.getByLabel("Descripción").fill("Medición semanal de entregas.");
  await p
    .getByLabel("Enunciado")
    .fill("¿Entregamos todos los pedidos a tiempo?");
  await p.getByLabel("Dimensión").fill("Puntualidad");
  await p
    .getByLabel("Acción recomendada")
    .fill("Registra cada demora de esta semana.");
  await click("Eliminar respuesta 5");
  await click("Eliminar respuesta 4");
  await click("Eliminar respuesta 3");
  await p.getByLabel("Respuesta 1", { exact: true }).fill("No");
  await p.getByLabel("Respuesta 2", { exact: true }).fill("Sí");
  await p.getByLabel("Puntos 2", { exact: true }).fill("100");
  await click("Publicar test");
  await expect(p.getByText("Test publicado en el catálogo.")).toBeVisible();
  const entry = p.locator(".entry").filter({ hasText: "Entregas puntuales" });
  await entry.getByText("Editar").click();
  await expect(p.getByLabel("Respuesta 2", { exact: true })).toHaveValue("Sí");
  await expect(p.getByLabel("Puntos 2", { exact: true })).toHaveValue("100");
});
test("Examen con certificado, reintento y verificación pública", async ({
  page: p,
  browser,
}) => {
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const exam = async (answers) => {
    for (const [i, n] of answers.entries()) {
      await expect(
        p.getByText("Pregunta " + (i + 1) + " de 10", { exact: true }),
      ).toBeVisible();
      await p.getByRole("radio").nth(n).click();
      await click(i === 9 ? "Finalizar" : "Siguiente");
    }
  };
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("http://127.0.0.1:4321/");
  await click("Generales");
  await expect(
    p.getByText("Comunicación interna", { exact: true }),
  ).toBeVisible();
  await click("Con certificado");
  await expect(p.locator("article")).toHaveCount(4);
  await p.screenshot({
    path: "test-results/certificados-movil.png",
    animations: "disabled",
  });
  await p
    .locator("article")
    .filter({ hasText: "Atención al cliente" })
    .getByText("Empezar")
    .click();
  await exam(Array(10).fill(0));
  await p.locator("input[name=name]").fill("Carolina León");
  await p.locator("input[name=email]").fill("cert-pruebas@example.test");
  await p.locator("input[name=password]").fill("Prueba-segura-2026");
  await p.getByRole("checkbox").check();
  await click("Crear cuenta");
  await expect(p.getByText(/Aún no alcanzaste/)).toBeVisible({
    timeout: 20000,
  });
  await expect(p.getByText("Descargar certificado")).toHaveCount(0);
  await click("Volver a intentarlo");
  await exam([1, 3, 0, 2, 1, 0, 3, 2, 0, 2]);
  await expect(p.getByText(/Aprobaste · 100/)).toBeVisible({ timeout: 20000 });
  const [dl] = await Promise.all([
    p.waitForEvent("download"),
    p.getByText("Descargar certificado").click(),
  ]);
  await dl.saveAs("test-results/certificado.pdf");
  await p.getByText("Verificar certificado", { exact: true }).click();
  await expect(p.getByText("Certificado válido")).toBeVisible();
  const anonymous = await browser.newPage();
  await anonymous.goto(p.url());
  await expect(anonymous.getByText("Certificado válido")).toBeVisible();
  await expect(anonymous.getByText(/Titular · C. L./)).toBeVisible();
  await anonymous.close();
  await p.setViewportSize({ width: 1400, height: 960 });
  await click("Certificados");
  await expect(p.getByText("Descargar certificado")).toHaveCount(1);
  await click("Ver tests con certificado");
  await expect(p.locator("article")).toHaveCount(4);
  await p.screenshot({
    path: "test-results/certificados.png",
    animations: "disabled",
  });
});
