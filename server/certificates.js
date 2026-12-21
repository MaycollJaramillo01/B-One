import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { origin, one } from "./db.js";
import { fail } from "./services.js";

export function assess(test, result, user, attempt) {
  if (!test.passMark) return;
  result.passMark = test.passMark;
  result.attempt = attempt;
  result.passed = result.score >= test.passMark;
  result.level = result.passed ? "Aprobado" : "Por reforzar";
  const focus = result.areas[0].name;
  result.summary =
    "Obtuviste " +
    result.score +
    " de 100 puntos en el intento " +
    attempt +
    ". El mínimo de aprobación es " +
    test.passMark +
    ". " +
    (result.passed
      ? "Aprobaste la evaluación de B One y puedes descargar tu certificado interno."
      : "Repasa " +
        focus.toLowerCase() +
        " antes de volver a presentar el test.");
  result.findings = [
    result.score === 100
      ? "Alcanzaste la puntuación máxima. Practica lo aprendido con un caso real."
      : "La dimensión con menor puntuación fue " +
        focus +
        " (" +
        result.areas[0].score +
        "/100).",
    result.passed
      ? "Has alcanzado el criterio de aprobación establecido para este test."
      : "Te faltan " +
        (test.passMark - result.score) +
        " puntos para alcanzar el mínimo de aprobación.",
  ];
  if (result.passed)
    result.certificate = {
      code: randomUUID(),
      holder: user.name,
      issued: new Date().toISOString(),
    };
}

function date(s) {
  return new Date(s).toLocaleDateString("es-CO", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
async function certificate(res, row) {
  const { title, score, passMark, certificate: c } = row.result;
  const url = origin + "/#verificar/" + c.code;
  const qr = await QRCode.toBuffer(url, {
    width: 360,
    margin: 2,
    errorCorrectionLevel: "M",
  });
  const doc = new PDFDocument({
    size: "A4",
    layout: "landscape",
    margin: 0,
    info: { Title: "Certificado de aprobación · " + title, Author: "B One" },
  });
  res.attachment("B-One-certificado-" + c.code + ".pdf");
  doc.pipe(res);
  const w = doc.page.width,
    h = doc.page.height;
  const ink = "#201744",
    purple = "#6226cc",
    teal = "#067d76";
  function line(
    value,
    x,
    y,
    width,
    size,
    color = ink,
    bold = false,
    align = "left",
  ) {
    doc
      .font(bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(size)
      .fillColor(color);
    while (doc.widthOfString(value) > width && size > 9) doc.fontSize(--size);
    doc.text(value, x, y, { width, align, lineBreak: false });
  }
  doc.rect(0, 0, w, h).fill("#f6f5fd");
  doc.rect(18, 18, w - 36, h - 36).fill("white");
  doc.rect(18, 18, 10, h - 36).fill(purple);
  doc.rect(18, 395, 10, h - 413).fill("#14b5a2");
  doc
    .rect(36, 36, w - 72, h - 72)
    .lineWidth(0.8)
    .stroke("#ded9ef");
  line("B One", 65, 62, 150, 27, ink, true);
  line("by Butterfly", 66, 93, 150, 11, purple);
  line("FORMACIÓN ORGANIZACIONAL", 450, 72, 325, 10, teal, true, "right");
  line("Certificado de aprobación", 65, 140, 708, 40, ink, true);
  line("B One certifica que", 66, 207, 700, 15);
  line(c.holder, 65, 239, 700, c.holder.length > 50 ? 20 : 31, purple, true);
  line("aprobó la evaluación de conocimientos", 66, 292, 700, 15);
  line(title, 65, 322, 700, 25, ink, true);
  line(
    "Resultado   " +
      score +
      "/100        Mínimo de aprobación   " +
      passMark +
      "/100",
    66,
    374,
    690,
    14,
    teal,
    true,
  );
  doc.moveTo(65, 415).lineTo(774, 415).stroke("#ded9ef");
  line("Emitido el " + date(c.issued), 65, 439, 560, 13, ink, true);
  line("Código de verificación   " + c.code, 65, 467, 585, 11);
  line(origin + "/#verificar", 65, 490, 570, 11, purple);
  line(
    "Certificado interno de B One. Sin acreditación académica ni profesional externa.",
    65,
    527,
    600,
    10,
    "#5e5975",
  );
  doc.image(qr, 663, 427, { width: 110 });
  line("Verificar", 665, 538, 106, 9, ink, true, "center");
  doc.end();
}
export function certificateRoutes(app, auth, limit) {
  app.get("/api/certificates/:id", auth, async (req, res) => {
    const row = await one(
      "SELECT result FROM reports WHERE id=$1 AND (owner=$2 OR $3::boolean)",
      [z.uuid().parse(req.params.id), req.user.id, req.user.admin],
    );
    if (!row?.result?.certificate) fail(404, "Certificado no disponible.");
    await certificate(res, row);
  });
  app.get("/api/verify/:code", limit(50), async (req, res) => {
    const code = z.uuid().parse(req.params.code).toLowerCase();
    const row = await one(
      "SELECT result FROM reports WHERE result->'certificate'->>'code'=$1",
      [code],
    );
    if (!row)
      fail(
        404,
        "No hay ningún certificado con ese código en esta instalación.",
      );
    const { certificate: c, title } = row.result;
    const initials = c.holder
      .trim()
      .split(/\s+/)
      .map((s) => s[0].toUpperCase() + ".")
      .join(" ");
    res.json({ title, initials, issued: date(c.issued), code });
  });
}
