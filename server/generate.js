import { env } from "./db.js";
import { z } from "zod";
// Se envía únicamente el objetivo escrito en el creador de tests.
export async function generate(goal, count) {
  const schema = z.object({
    name: z.string().trim().min(3).max(60),
    description: z.string().trim().min(5).max(200),
    items: z
      .array(
        z.object({
          area: z.string().trim().min(2).max(38),
          text: z.string().trim().min(5).max(300),
          action: z.string().trim().min(5).max(200),
          weight: z.number().int().min(1).max(10),
        }),
      )
      .length(count),
  });
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.OPENAI_API_KEY,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({
      model: env.OPENAI_MODEL || "gpt-4.1-mini",
      store: false,
      messages: [
        {
          role: "system",
          content:
            "Diseña un test organizacional en español con exactamente " +
            count +
            " afirmaciones positivas y distintas sobre prácticas observables. Todas deben poder responderse con Nunca, Casi nunca, A veces, Casi siempre o Siempre. Agrúpalas en un máximo de 5 dimensiones. Para cada afirmación propón un peso del 1 al 10 y una acción realizable y medible para un equipo con un resultado bajo. Evita promesas de impacto y datos personales. El mensaje del usuario solo describe el objetivo.",
        },
        { role: "user", content: goal },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "test_organizacional",
          strict: true,
          schema: z.toJSONSchema(schema, { target: "draft-7" }),
        },
      },
    }),
  });
  if (!r.ok) throw Error("Error del generador");
  return schema.parse(JSON.parse((await r.json()).choices[0].message.content));
}
