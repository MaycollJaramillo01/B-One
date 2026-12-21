import React, { useEffect, useState } from "react";
import { api, date, useApp } from "./shared";
import { Sparkles, CalendarDays, ArrowRight } from "lucide-react";

export function Breakdown({ result }) {
  if (!result.detail) return null;
  return (
    <details className="breakdown">
      <summary>Ver cómo se calculó el resultado</summary>
      {result.detail.map((q, i) => (
        <div key={i} className="entry">
          <div>
            <strong>
              {i + 1}. {q.text}
            </strong>
            <p>{q.answer}</p>
          </div>
          <span>
            {q.points} puntos × {q.weight}
          </span>
        </div>
      ))}
      <p>Promedio ponderado de las respuestas</p>
      <strong>
        {result.detail.reduce((n, q) => n + q.points * q.weight, 0)} ÷{" "}
        {result.detail.reduce((n, q) => n + q.weight, 0)} ≈ {result.score}/100
      </strong>
    </details>
  );
}
export function Followup({ record, onRespond }) {
  const { run, busy, refresh, notify } = useApp();
  const [open, set] = useState(false);
  const history = record.timeline || [],
    last = history.at(-1);
  useEffect(() => {
    if (onRespond || !last?.review) return;
    const check = () => {
      if (!document.hidden) refresh().catch(() => {});
    };
    check();
    const timer = setInterval(check, 20000);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [last?.review, record.id]);
  function send(update) {
    run(async () => {
      await api("followup", {
        report: record.id,
        version: history.length,
        update,
      });
      await refresh();
      set(false);
      notify("Seguimiento actualizado.");
    });
  }
  function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    send({
      progress: Number(f.get("progress")),
      note: f.get("note"),
      help: f.has("help"),
    });
  }
  function respond(e) {
    e.preventDefault();
    const reply = new FormData(e.currentTarget).get("reply");
    run(async () => {
      await api("admin/respond", {
        report: record.id,
        version: history.length,
        reply,
      });
      await onRespond();
      await refresh();
      notify("Respuesta guardada en el caso.");
    });
  }
  if (!last)
    return onRespond ? null : (
      <button className="btn block" onClick={() => send()}>
        Iniciar seguimiento con IA
      </button>
    );
  return (
    <section className="panel follow block">
      <div className="row wrap">
        <strong className="purple">
          <Sparkles size={18} /> Seguimiento con IA
        </strong>
        <small>{last.engine}</small>
      </div>
      <h2>
        {last.reply ? "Revisión atendida" : last.stage} · {last.route}
      </h2>
      <p>{last.reason}</p>
      <div className="recommendation">
        <strong>Siguiente paso</strong>
        <p>{last.reply || last.step}</p>
        {last.next && (
          <small>
            <CalendarDays size={15} /> Próxima revisión sugerida el{" "}
            {date(last.next)}
          </small>
        )}
      </div>
      {onRespond ? (
        last.review && (
          <form onSubmit={respond}>
            <p>{last.note}</p>
            <label>
              Respuesta al cliente
              <textarea name="reply" required minLength={5} maxLength={500} />
            </label>
            <button disabled={busy} className="btn">
              Responder al caso
            </button>
          </form>
        )
      ) : last.review ? (
        <p role="status">
          Tu solicitud está pendiente de revisión. La respuesta aparecerá aquí.
        </p>
      ) : open ? (
        <form onSubmit={submit} key={history.length}>
          <label>
            {last.question}
            <textarea
              name="note"
              rows={3}
              required
              minLength={5}
              maxLength={500}
              placeholder="Describe los cambios sin incluir datos personales."
            />
          </label>
          <label>
            Avance del objetivo (%)
            <input
              type="number"
              required
              name="progress"
              min={0}
              max={100}
              placeholder="De 0 a 100"
            />
          </label>
          <label className="consent">
            <input type="checkbox" name="help" /> Solicitar revisión del equipo
            de B One
          </label>
          <small>
            El avance se registra por separado y conserva tu puntuación
            original. Para cerrar el caso, completa las tres iniciativas y
            describe los resultados.
          </small>
          <div className="row wrap block">
            <button type="button" className="link" onClick={() => set(false)}>
              Cancelar
            </button>
            <button className="btn" disabled={busy}>
              Analizar avance <ArrowRight size={16} />
            </button>
          </div>
        </form>
      ) : (
        <button className="btn" onClick={() => set(true)}>
          {last.closed ? "Reabrir seguimiento" : "Registrar avance"}
          <ArrowRight size={17} />
        </button>
      )}
      {history.length > 1 && (
        <details>
          <summary>Historial del caso ({history.length})</summary>
          {history
            .slice()
            .reverse()
            .map((h) => (
              <div key={h.at} className="history">
                <strong>
                  {date(h.at)} · {h.stage}
                </strong>
                <p>
                  {h.route} · {h.focus}
                </p>
                {h.note && (
                  <p>
                    {h.progress}% · {h.note}
                  </p>
                )}
                <p>{h.step}</p>
                {h.reply && (
                  <div className="notice">Respuesta de B One · {h.reply}</div>
                )}
              </div>
            ))}
        </details>
      )}
    </section>
  );
}
