import React, { createContext, useContext, useEffect, useRef } from "react";
import {
  MessagesSquare,
  Users,
  Clock,
  RefreshCw,
  FolderKanban,
  Headset,
  ChartSpline,
  Presentation,
  Network,
  Cpu,
  ShieldCheck,
  Settings,
  Leaf,
  ChartNoAxesCombined,
  X,
  ArrowRight,
  Download,
} from "lucide-react";
export const Context = createContext(null);
export const useApp = () => useContext(Context);
export const money = (n) =>
  n ? "$" + n.toLocaleString("es-CO") + " COP" : "Gratis";
export const date = (d) =>
  new Date(d).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const status = {
  APPROVED: "Aprobado",
  PENDING: "Pendiente",
  ERROR: "Error",
  DECLINED: "Rechazado",
  VOIDED: "Anulado",
};
export const go = (path) => {
  location.hash = path;
};
export async function api(path, body) {
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "Vuelve a intentarlo.");
  return result;
}
export function SymbolIcon({ id }) {
  const Icon =
    {
      comunicacion: MessagesSquare,
      clima: Users,
      tiempo: Clock,
      cambio: RefreshCw,
      proyectos: FolderKanban,
      servicio: Headset,
      mejora: ChartSpline,
      liderazgo: Presentation,
      dna: Network,
      ai: Cpu,
      gov: ShieldCheck,
      process: Settings,
      esg: Leaf,
      evolution: ChartNoAxesCombined,
    }[id] || Network;
  return (
    <span className={"symbol " + id}>
      <Icon size={25} />
    </span>
  );
}
export function Modal({ children, close }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialog-body">
        <button aria-label="Cerrar" className="close icon" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function Steps({
  step = 1,
  labels = [
    "Selecciona tus diagnósticos",
    "Completa la evaluación",
    "Obtén tus resultados",
  ],
}) {
  return (
    <div className="steps">
      {labels.map((x, i) => (
        <div key={x} className={i + 1 <= step ? "current" : ""}>
          <b>{i + 1}</b>
          {x}
        </div>
      ))}
    </div>
  );
}
export function Hero({ title, children }) {
  return (
    <div className="hero">
      <div>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
    </div>
  );
}
export const Pdf = ({ id }) => (
  <a
    className="btn soft"
    target="_blank"
    rel="noopener"
    href={"/api/pdf/" + id}
  >
    <Download size={17} /> Descargar PDF
  </a>
);
export function Empty({ title, children }) {
  return (
    <section className="panel empty">
      <h2>{title}</h2>
      <p>{children}</p>
      <button className="btn" onClick={() => go("inicio")}>
        Explorar diagnósticos <ArrowRight size={17} />
      </button>
    </section>
  );
}
