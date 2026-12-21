import { spawn } from "node:child_process";
import { once } from "node:events";
if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(".env");
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
}
const url = "http://127.0.0.1:4317";
function open() {
  spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url], {
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  }).unref();
}
try {
  const r = await fetch(url + "/api/state");
  if (!(await r.json()).local) throw Error();
  open();
} catch {
  process.env.PORT = "4317";
  const { server } = await import("./index.js");
  if (!server.listening) await once(server, "listening");
  console.log(
    "Deja esta ventana abierta. Para detener el servidor presiona Ctrl+C.",
  );
  open();
}
