import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Plus,
  ArrowLeft,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  Save,
  Eye,
  CheckCircle2,
} from "lucide-react";
import { api, useApp, go, money, SymbolIcon, Modal } from "./shared";
import "./builder.css";
const blank = () => ({
  area: "",
  text: "",
  weight: 1,
  action: "",
  choices: ["Nunca", "Casi nunca", "A veces", "Casi siempre", "Siempre"].map(
    (label, i) => ({ label, points: i * 25 }),
  ),
});
const fresh = () => ({
  name: "",
  description: "",
  minutes: 5,
  category: "Personalizado",
  price: 0,
  passMark: 0,
  revision: 0,
  items: [blank()],
});
function Preview({ test, close }) {
  const [answers, set] = useState({});
  const total = test.items.reduce((n, q) => n + Number(q.weight), 0);
  const score = test.items.reduce(
    (n, q, i) => n + (q.choices[answers[i]]?.points || 0) * q.weight,
    0,
  );
  return (
    <Modal close={close}>
      <small>Vista previa · No se guardan respuestas</small>
      <h2>{test.name}</h2>
      {test.items.map((q, i) => (
        <section key={i}>
          <p>
            {i + 1}. {q.text}
          </p>
          <div className="options">
            {q.choices.map((c, j) => (
              <label key={j}>
                <input
                  type="radio"
                  name={"prev" + i}
                  onChange={() => set({ ...answers, [i]: j })}
                />
                {c.label} · {c.points} pts
              </label>
            ))}
          </div>
        </section>
      ))}
      <h3>
        {test.passMark > 0 && (
          <small>Mínimo de aprobación · {test.passMark}/100</small>
        )}
        {Object.keys(answers).length === test.items.length && total
          ? "Resultado de prueba · " + Math.round(score / total) + "/100"
          : "Responde todas las preguntas"}
      </h3>
    </Modal>
  );
}
export function Builder() {
  const { run, busy, refresh, notify, canGenerate } = useApp();
  const [original, cloud] = useState(false);
  const [rows, set] = useState([]),
    [test, edit] = useState(null),
    [goal, topic] = useState(""),
    [count, amount] = useState(6),
    [index, pick] = useState(0),
    [preview, show] = useState(false);
  async function load() {
    set(await api("admin/tests"));
  }
  useEffect(() => {
    run(load);
  }, []);
  function open(t) {
    edit(t);
    pick(0);
    window.scrollTo(0, 0);
  }
  function commit(mode, t = test) {
    run(async () => {
      await api("admin/tests", {
        mode,
        test: { ...t, price: Number(t.price), minutes: Number(t.minutes) },
      });
      await refresh();
      await load();
      open(null);
      notify(
        {
          publish: "Test publicado en el catálogo.",
          draft: "Borrador guardado.",
          archive: "Test archivado.",
          restore: "Test restaurado.",
        }[mode],
      );
    });
  }
  function generate(e) {
    e.preventDefault();
    run(async () =>
      open(
        await api("admin/propose", { goal, count: Number(count), original }),
      ),
    );
  }
  if (!test)
    return (
      <div className="builder">
        <div className="row wrap">
          <h1>Tests y puntuaciones</h1>
          <button className="btn" onClick={() => open(fresh())}>
            <Plus size={18} />
            Crear test
          </button>
        </div>
        <form className="panel tint block" onSubmit={generate}>
          <h2>
            <Sparkles size={22} /> Crear con IA
          </h2>
          <p>
            Describe qué quieres evaluar. La IA local seleccionará las preguntas
            más relacionadas del banco de B One para que las revises antes de
            publicar.
          </p>
          {canGenerate && (
            <label className="consent">
              <input
                type="checkbox"
                checked={original}
                onChange={(e) => cloud(e.target.checked)}
              />
              Redactar preguntas nuevas con OpenAI. Se enviará el objetivo al
              proveedor.
            </label>
          )}
          <div className="prompt">
            <label>
              Objetivo del test
              <input
                required
                minLength={5}
                maxLength={180}
                value={goal}
                onChange={(e) => topic(e.target.value)}
                placeholder="Ej. Comunicación y liderazgo de los equipos"
              />
            </label>
            <label>
              Preguntas
              <input
                type="number"
                required
                min={1}
                max={12}
                value={count}
                onChange={(e) => amount(e.target.value)}
              />
            </label>
            <button className="btn" disabled={busy}>
              {busy ? "Preparando…" : "Generar borrador"}
            </button>
          </div>
        </form>
        <section className="panel">
          <h2>Biblioteca de tests</h2>
          {rows.map((r) => {
            const t = { ...(r.draft || r.live), revision: r.revision };
            return (
              <div className="entry" key={r.id}>
                <SymbolIcon id={r.id} />
                <div>
                  <strong>{t.name}</strong>
                  <small>
                    {r.archived
                      ? "Archivado"
                      : r.draft
                        ? r.live
                          ? "Publicado con cambios en borrador"
                          : "Borrador"
                        : "Publicado"}{" "}
                    · {t.items.length} preguntas · {money(t.price)}{" "}
                    {t.passMark > 0
                      ? " · Certificado desde " + t.passMark + "/100"
                      : ""}
                  </small>
                </div>
                <div className="tools">
                  <button className="link" onClick={() => open(t)}>
                    Editar
                  </button>
                  <button
                    aria-label={"Duplicar " + t.name}
                    title="Duplicar"
                    className="icon"
                    onClick={() =>
                      open({
                        ...t,
                        id: undefined,
                        revision: 0,
                        name: ("Copia de " + t.name).slice(0, 60),
                      })
                    }
                  >
                    <Copy size={17} />
                  </button>
                  {r.id !== "dna" && r.live && (
                    <button
                      className="link subtle"
                      onClick={() => {
                        if (
                          r.archived ||
                          confirm(
                            "¿Ocultar este test del catálogo? Las compras existentes se conservan.",
                          )
                        )
                          commit(r.archived ? "restore" : "archive", t);
                      }}
                    >
                      {r.archived ? "Restaurar" : "Archivar"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      </div>
    );
  const q = test.items[index];
  function patch(delta) {
    edit({ ...test, ...delta });
  }
  function update(delta) {
    patch({
      items: test.items.map((item, i) =>
        i === index ? { ...item, ...delta } : item,
      ),
    });
  }
  function changeChoice(i, delta) {
    update({
      choices: q.choices.map((item, j) =>
        i === j ? { ...item, ...delta } : item,
      ),
    });
  }
  function move(by) {
    const list = [...test.items];
    list.splice(index + by, 0, ...list.splice(index, 1));
    patch({ items: list });
    pick(index + by);
  }
  function field(key, label, len, numeric = false) {
    return (
      <label>
        {label}
        <input
          value={test[key]}
          required
          type={numeric ? "number" : "text"}
          min={key === "minutes" ? 1 : 0}
          max={numeric ? len : undefined}
          maxLength={numeric ? undefined : len}
          onChange={(e) => patch({ [key]: e.target.value })}
        />
      </label>
    );
  }
  return (
    <div className="builder">
      <button
        className="link"
        onClick={() => {
          if (confirm("¿Salir del editor sin guardar los cambios?")) open(null);
        }}
      >
        <ArrowLeft size={16} /> Biblioteca de tests
      </button>
      <div className="row wrap block">
        <h1>{test.id ? "Editar test" : "Nuevo test"}</h1>
        <button className="btn soft" onClick={() => show(true)}>
          <Eye size={17} />
          Vista previa
        </button>
      </div>
      <section className="panel">
        <div className="fields">
          {field("name", "Nombre del test", 60)}
          {field("category", "Categoría", 30)}
          {field("minutes", "Minutos", 180, true)}
          {field("price", "Precio en COP", 10000000, true)}
        </div>
        {field("description", "Descripción", 200)}
        {test.id !== "dna" && (
          <div className="cert-config">
            <label className="consent">
              <input
                type="checkbox"
                checked={test.passMark !== undefined && test.passMark !== 0}
                onChange={(e) => patch({ passMark: e.target.checked ? 80 : 0 })}
              />
              Emitir certificado interno de B One al aprobar
            </label>
            {test.passMark !== undefined && test.passMark !== 0 && (
              <>
                <label>
                  Mínimo para aprobar (1 a 100)
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={test.passMark}
                    onChange={(e) =>
                      patch({
                        passMark:
                          e.target.value === "" ? "" : Number(e.target.value),
                      })
                    }
                  />
                </label>
                <small>
                  Asigna 100 puntos a una sola respuesta por pregunta y 0 al
                  resto. El cliente puede repetir el test hasta aprobar.
                </small>
              </>
            )}
          </div>
        )}
        <small>
          Escribe 0 para ofrecerlo gratis. Para cambiar el tipo de acceso de un
          test publicado, crea una copia.
        </small>
      </section>
      <div className="editor block">
        <section className="panel">
          <h3>Preguntas ({test.items.length})</h3>
          <div className="question-list">
            {test.items.map((item, i) => (
              <button
                key={i}
                aria-pressed={index === i}
                onClick={() => pick(i)}
              >
                <span>{i + 1}</span>
                {item.text || "Nueva pregunta"}
              </button>
            ))}
          </div>
          <button
            className="link"
            disabled={test.items.length >= 40}
            onClick={() => {
              patch({ items: [...test.items, blank()] });
              pick(test.items.length);
            }}
          >
            <Plus size={16} />
            Añadir pregunta
          </button>
        </section>
        <section className="panel">
          <div className="row">
            <h2>Pregunta {index + 1}</h2>
            <div className="tools">
              <button
                aria-label="Subir pregunta"
                className="icon"
                disabled={!index}
                onClick={() => move(-1)}
              >
                <ArrowUp size={16} />
              </button>
              <button
                aria-label="Bajar pregunta"
                className="icon"
                disabled={index === test.items.length - 1}
                onClick={() => move(1)}
              >
                <ArrowDown size={16} />
              </button>
              <button
                aria-label="Eliminar pregunta"
                className="icon"
                disabled={test.items.length === 1}
                onClick={() => {
                  patch({ items: test.items.filter((item, i) => i !== index) });
                  pick(Math.max(index - 1, 0));
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
          <label>
            Enunciado
            <textarea
              rows={3}
              maxLength={300}
              value={q.text}
              onChange={(e) => update({ text: e.target.value })}
            />
          </label>
          <div className="pair">
            <label>
              Dimensión
              <input
                list="areas"
                maxLength={38}
                value={q.area}
                onChange={(e) => update({ area: e.target.value })}
              />
              <datalist id="areas">
                {[...new Set(test.items.map((a) => a.area))].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </datalist>
            </label>
            <label>
              Peso (1 a 10)
              <input
                type="number"
                min="1"
                max="10"
                value={q.weight}
                onChange={(e) =>
                  update({
                    weight: e.target.value === "" ? "" : Number(e.target.value),
                  })
                }
              />
            </label>
          </div>
          <div className="choice">
            <strong>Respuesta</strong>
            <strong>Puntos</strong>
          </div>
          {q.choices.map((c, i) => (
            <div className="choice" key={i}>
              <input
                aria-label={"Respuesta " + (i + 1)}
                value={c.label}
                maxLength={100}
                onChange={(e) => changeChoice(i, { label: e.target.value })}
              />
              <input
                type="number"
                min={0}
                max={100}
                aria-label={"Puntos " + (i + 1)}
                value={c.points}
                onChange={(e) =>
                  changeChoice(i, {
                    points: e.target.value === "" ? "" : Number(e.target.value),
                  })
                }
              />
              <button
                className="icon"
                aria-label={"Eliminar respuesta " + (i + 1)}
                disabled={q.choices.length <= 2}
                onClick={() =>
                  update({ choices: q.choices.filter((_, n) => n !== i) })
                }
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button
            className="link"
            disabled={q.choices.length >= 8}
            onClick={() =>
              update({ choices: [...q.choices, { label: "", points: 0 }] })
            }
          >
            <Plus size={16} />
            Añadir respuesta
          </button>
          <label>
            Acción recomendada si se detecta una brecha
            <textarea
              value={q.action}
              rows={3}
              maxLength={200}
              onChange={(e) => update({ action: e.target.value })}
            />
          </label>
          <p className="notice">
            Asigna de 0 a 100 puntos a cada opción. El resultado es la suma de
            los puntos multiplicados por su peso, dividida por la suma de los
            pesos. Usa más puntos para las prácticas más favorables.
          </p>
        </section>
      </div>
      <div className="savebar">
        <button
          className="btn soft"
          disabled={busy}
          onClick={() => commit("draft")}
        >
          <Save size={16} />
          Guardar borrador
        </button>
        <button
          className="btn"
          disabled={busy}
          onClick={() => commit("publish")}
        >
          <CheckCircle2 size={16} />
          Publicar test
        </button>
      </div>
      {preview && <Preview test={test} close={() => show(false)} />}
    </div>
  );
}
