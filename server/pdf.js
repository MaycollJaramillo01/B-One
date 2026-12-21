import PDFDocument from "pdfkit";
export function render(res, report) {
  const { result: r, created, product } = report;
  res.attachment("B-One-" + product + ".pdf");
  const doc = new PDFDocument({
    size: "A4",
    margin: 46,
    info: { Title: r.title, Author: "B One" },
  });
  doc.pipe(res);
  const text = (
    str,
    x,
    y,
    size = 11,
    color = "#252140",
    bold = false,
    width = 500,
  ) =>
    doc
      .font(bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(size)
      .fillColor(color)
      .text(str, x, y, { width, lineGap: 3 });
  function header(page, heading) {
    doc.rect(0, 0, 596, 105).fill("#201746");
    text(
      "B One   /   " + new Date(created).toLocaleDateString("es-CO"),
      46,
      24,
      12,
      "#a3f2ec",
      true,
    );
    text(heading, 46, 47, heading.length > 40 ? 16 : 22, "white", true);
    text(
      "B One by Butterfly     /     " + r.source + "     /     Uso orientativo",
      46,
      773,
      9,
      "#685c80",
    );
    text(
      page + "   /   " + (report.timeline?.length ? 3 : 2),
      506,
      773,
      9,
      "#685c80",
      false,
      45,
    );
  }
  header(1, r.title);
  text(r.score + " / 100     " + r.level, 46, 132, 21, "#6125cd", true);
  text("Resumen ejecutivo", 46, 182, 15, "#22164c", true);
  text(r.summary, 46, 210);
  text("Resultados por dimensión", 46, 346, 15, "#22164c", true);
  r.areas.forEach((a, i) => {
    const y = 384 + i * 35;
    text(a.name, 46, y, 11, "#252140", true, 197);
    doc.roundedRect(248, y, 250, 10, 4).fill("#f0ecfb");
    if (a.score)
      doc
        .roundedRect(248, y, 2.5 * a.score, 10, 4)
        .fill(i % 2 ? "#6625d4" : "#16bca8");
    text(String(a.score), 515, y, 11, "#252140", true, 35);
  });
  text(
    "Se multiplica la puntuación de cada respuesta por el peso de la pregunta. La suma de esos productos se divide por el peso total y se redondea al entero más cercano.",
    46,
    653,
    11,
    "#5c5770",
  );
  doc.addPage();
  header(2, "Plan de evolución");
  text("Hallazgos", 46, 137, 17, "#22164c", true);
  r.findings.forEach((f, i) => text(f, 46, 175 + i * 77));
  text("Iniciativas prioritarias", 46, 341, 17, "#22164c", true);
  r.actions.forEach((a, i) => {
    const y = 386 + i * 117;
    text(
      "Día " + (i + 1) * 30 + "    /    " + (r.areas[i] || r.areas[0]).name,
      46,
      y,
      13,
      "#6125cd",
      true,
    );
    text(a, 46, y + 24);
  });
  const last = report.timeline?.at(-1);
  if (last) {
    doc.addPage();
    header(3, "Seguimiento del caso");
    text(
      last.reply ? "Revisión atendida" : last.stage,
      46,
      138,
      18,
      "#6125cd",
      true,
    );
    text(last.route + "  /  " + last.focus, 46, 173, 14, "#22164c", true);
    text(last.reason, 46, 209);
    text("Siguiente paso", 46, 295, 15, "#22164c", true);
    text(last.reply || last.step, 46, 325);
    if (!last.closed) {
      text("Próxima revisión sugerida", 46, 489, 15, "#22164c", true);
      text(new Date(last.next).toLocaleDateString("es-CO"), 46, 519);
      text(last.question, 46, 555);
    }
    text(
      last.engine + "  /  " + new Date(last.at).toLocaleDateString("es-CO"),
      46,
      696,
      10,
      "#685c80",
    );
  }
  doc.end();
}
