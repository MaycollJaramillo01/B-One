import { readFileSync } from "node:fs";
import { Tokenizer } from "@huggingface/tokenizers";
import { InferenceSession, Tensor } from "onnxruntime-node";
let ready;
async function load() {
  const json = (name) =>
    JSON.parse(
      readFileSync(
        new URL("../models/" + name + ".json", import.meta.url),
        "utf8",
      ),
    );
  const tokenizer = new Tokenizer(json("tokenizer"), json("tokenizer_config"));
  const session = await InferenceSession.create("models/model_quantized.onnx", {
    executionProviders: ["cpu"],
    intraOpNumThreads: 2,
    interOpNumThreads: 1,
  });
  return { tokenizer, session };
}
// Mean pooling de tokens y normalización L2 para comparar textos por coseno.
// Solo se cachean ejemplos estáticos, nunca las notas o el perfil de un cliente.
const known = new Map();
async function embed(text, cache = false) {
  if (cache && known.has(text)) return known.get(text);
  const { session, tokenizer } = await (ready ??= load());
  const tokens = tokenizer.encode(text).ids;
  const ids =
    tokens.length <= 128 ? tokens : [...tokens.slice(0, 127), tokens.at(-1)];
  const size = ids.length;
  const tensor = (values) =>
    new Tensor("int64", BigInt64Array.from(values, BigInt), [1, size]);
  const { last_hidden_state: out } = await session.run({
    input_ids: tensor(ids),
    attention_mask: tensor(ids.map(() => 1)),
    token_type_ids: tensor(ids.map(() => 0)),
  });
  const vector = new Float32Array(out.dims[2]);
  for (let i = 0; i < out.data.length; i++)
    vector[i % vector.length] += out.data[i];
  const length = Math.hypot(...vector);
  const unit = vector.map((n) => n / length);
  if (cache) known.set(text, unit);
  return unit;
}
export async function rank(query, options, cache = false) {
  const target = await embed(query);
  const scores = [];
  for (const option of options) {
    const v = await embed(option, cache);
    scores.push(v.reduce((sum, x, i) => sum + x * target[i], 0));
  }
  return scores;
}
const routes = [
  [
    "Equipo y liderazgo",
    "personal, responsabilidades, talento, conflictos de equipo, formación, personas, cultura y comunicación",
    "Alinea al equipo en una reunión breve y deja por escrito quién se hará cargo.",
    "¿Qué responsabilidad asumió cada persona y qué dificultad quedó sin resolver?",
  ],
  [
    "Mejora de procesos",
    "tareas, eficiencia de procesos, demoras, errores operativos, tiempos, entregas, automatización",
    "Sigue una solicitud de principio a fin y mide en qué paso se detiene.",
    "¿Qué paso retrasó la entrega y cuánto tiempo tomó esta vez?",
  ],
  [
    "Uso responsable de IA",
    "inteligencia artificial, datos sensibles, modelos, riesgos, supervisión humana, privacidad, gobierno de IA",
    "Prueba un caso con datos ficticios y define quién revisa el resultado antes de usarlo.",
    "¿Qué error identificó el revisor y qué control funcionó?",
  ],
  [
    "Sostenibilidad",
    "impacto ambiental, consumo, residuos, comunidad, materiales, proveedores, energía",
    "Elige una unidad de medida y compara dos periodos de actividad equivalentes.",
    "¿Qué variación mediste y qué cambio podría explicarla?",
  ],
  [
    "Estrategia y recursos",
    "prioridades, estrategia, crecimiento, objetivos, presupuesto, inversiones, visión, proyectos de transformación",
    "Escoge una meta, un indicador y un límite de recursos para el primer ensayo.",
    "¿Qué resultado se obtuvo frente a la meta y qué recurso hizo falta?",
  ],
  [
    "Atención al cliente",
    "ventas, servicio, satisfacción del cliente, quejas, experiencia, reclamos, fidelización",
    "Revisa tres interacciones con clientes y corrige el problema más repetido.",
    "¿Cómo respondieron los clientes después del cambio?",
  ],
];
const signals = [
  "El equipo está bloqueado, necesitamos ayuda de una persona, hay un conflicto o riesgo que no podemos resolver.",
  "Tenemos avances parciales, estamos probando mejoras y quedan tareas por completar.",
  "La meta se cumplió, el resultado está comprobado y el proceso funciona de forma estable.",
];
export async function decide(result, profile, update = null, done = []) {
  const { areas, score } = result;
  const context = [profile?.goals, profile?.processes]
    .filter(Boolean)
    .join(" ")
    .slice(0, 320);
  const alignment = context
    ? await rank(
        context,
        areas.map((a) => a.name + " " + a.action),
      )
    : areas.map(() => 0);
  const priorities = areas
    .map((a, i) => ({ a, weight: 100 - a.score + 20 * alignment[i] }))
    .sort((a, b) => b.weight - a.weight);
  const focus = priorities[0].a;
  const query = [
    result.title,
    /\bAI\b/.test(result.title)
      ? "inteligencia artificial y modelos de IA"
      : "",
    focus.name,
    focus.evidence,
    focus.action,
    update?.note,
    context,
  ]
    .filter(Boolean)
    .join(". ");
  const fits = await rank(
    query,
    routes.map((r) => r[1]),
    true,
  );
  const [route, , suggestion, question] =
    Math.max(...fits) < 0.24
      ? [
          "Seguimiento de " + focus.name,
          "",
          focus.action,
          "¿Qué resultado obtuviste al aplicar la acción propuesta y cómo lo mediste?",
        ]
      : routes[fits.indexOf(Math.max(...fits))];
  const status = update ? await rank(update.note, signals, true) : [];
  const signal = status.indexOf(Math.max(...status));
  const scoreNow = update?.progress ?? focus.score;
  const blocked =
    update &&
    (update.help || scoreNow <= 20 || (signal === 0 && scoreNow < 75));
  const complete =
    update && scoreNow >= 80 && done.length === 3 && signal === 2 && !blocked;
  const stage = blocked
    ? "Revisión solicitada"
    : complete
      ? "Objetivo alcanzado"
      : scoreNow < 40
        ? "Intervención prioritaria"
        : scoreNow < 80
          ? "Prueba de mejora"
          : "Validación de resultados";
  const days = blocked
    ? 2
    : complete
      ? 0
      : scoreNow < 40
        ? 7
        : scoreNow < 80
          ? 14
          : 30;
  const step = blocked
    ? "El equipo de B One recibió la solicitud en el panel. Prepara un ejemplo del bloqueo para revisarlo en conjunto."
    : complete
      ? "Documenta la práctica que funcionó y compártela con el equipo. Puedes reabrir el seguimiento si cambia la situación."
      : scoreNow >= 80
        ? "Repite la medición con una muestra distinta y comprueba que la mejora se mantiene."
        : !update
          ? focus.action
          : suggestion;
  const reason =
    focus.name +
    " obtuvo " +
    focus.score +
    "/100 frente a un resultado global de " +
    score +
    "/100." +
    (update
      ? " El último avance declarado es de " +
        scoreNow +
        "%. " +
        (update.help
          ? "Se solicitó apoyo personal."
          : [
              "La nota sugiere un bloqueo.",
              "La nota sugiere trabajo en curso.",
              "La nota sugiere un resultado conseguido.",
            ][signal])
      : " Se priorizó esta dimensión por su puntuación" +
        (context ? " y su relación con los objetivos del perfil." : "."));
  return {
    route,
    stage,
    focus: focus.name,
    step,
    question,
    reason,
    days,
    at: new Date().toISOString(),
    next: days ? new Date(Date.now() + days * 86400000).toISOString() : null,
    review: !!blocked,
    closed: !!complete,
    engine: "MiniLM · IA local",
    ...update,
  };
}
