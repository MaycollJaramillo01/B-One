import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { rename, rm, mkdir } from "node:fs/promises";
import { pipeline } from "node:stream/promises";

const base =
  "https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/resolve/2c4055b12046f11709e9df2c122e59ffbdc2f900/";
const files = {
  "onnx/model_quantized.onnx":
    "66fc00f5f29afcaff34092e1bdd20008ca3918265a82fb9695a551e510cc4ebc",
  "tokenizer.json":
    "b60b6b43406a48bf3638526314f3d232d97058bc93472ff2de930d43686fa441",
  "tokenizer_config.json":
    "3f5961b9ac86288cccdb97f32fb848d6187c78e1603958c53f3ea1f296b7d8a2",
};
async function digest(file) {
  const hash = createHash("sha256");
  try {
    for await (const part of createReadStream(file)) hash.update(part);
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw e;
  }
  return hash.digest("hex");
}
await mkdir("models", { recursive: true });
for (const [name, expected] of Object.entries(files)) {
  const path = "models/" + name.split("/").at(-1);
  if ((await digest(path)) === expected) continue;
  const tmp = path + "." + process.pid + ".part";
  console.log("Descargando MiniLM", name);
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(base + name, {
        signal: AbortSignal.timeout(150000),
      });
      if (!r.ok) throw Error("Descarga de MiniLM: HTTP " + r.status);
      await pipeline(r.body, createWriteStream(tmp));
      if ((await digest(tmp)) !== expected)
        throw Error(
          "El archivo no coincide con la versión de MiniLM configurada.",
        );
      await rename(tmp, path);
      break;
    } catch (e) {
      await rm(tmp, { force: true });
      if (i === 2) throw e;
      await new Promise((resolve) => setTimeout(resolve, (i + 1) * 1500));
    }
  }
}
console.log("Modelo MiniLM verificado.");
