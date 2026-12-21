import { CertificateLink, Outcome } from "./Certificates";
import { Followup, Breakdown } from "./Followup";
import React from "react";
import { api, useApp, go, Hero, SymbolIcon, Pdf, date, Empty } from "./shared";
import { ArrowRight, Lightbulb, CheckCircle2 } from "lucide-react";
export function Library({ reportsOnly }) {
  const { reports, catalog, owned, completed } = useApp();
  const available = catalog.filter((p) => owned(p.id) && !completed(p.id));
  return (
    <>
      <Hero title={reportsOnly ? "Mis reportes" : "Mis diagnósticos"}>
        {reportsOnly
          ? "Consulta tus resultados y descarga los reportes en PDF."
          : "Continúa tus evaluaciones y consulta tus resultados."}
      </Hero>
      {!reportsOnly && !!available.length && (
        <section className="panel block">
          <h2>Disponibles</h2>
          {available.map((p) => (
            <div className="entry" key={p.id}>
              <SymbolIcon id={p.id} />
              <div>
                <strong>{p.name}</strong>
                <small>
                  {p.count} preguntas · {p.minutes} min
                </small>
              </div>
              <button className="btn" onClick={() => go("evaluar/" + p.id)}>
                Evaluar <ArrowRight size={16} />
              </button>
            </div>
          ))}
        </section>
      )}
      {reports.length ? (
        <section className="panel block">
          <h2>Evaluaciones completadas</h2>
          {reports.map((r) => (
            <div className="entry" key={r.id}>
              <SymbolIcon id={r.product} />
              <div>
                <strong>{r.result.title}</strong>
                <small>
                  {date(r.created)} · {r.result.score}/100{" "}
                  {r.result.attempt ? "· Intento " + r.result.attempt : ""}
                </small>
              </div>
              <button className="link" onClick={() => go("resultado/" + r.id)}>
                Ver resultado
              </button>
              <CertificateLink record={r} />
              <Pdf id={r.id} />
            </div>
          ))}
        </section>
      ) : reportsOnly ? (
        <Empty title="Aún no tienes reportes">
          Completa un diagnóstico para obtener tu primer reporte.
        </Empty>
      ) : null}
      {!reportsOnly && (
        <button className="link block" onClick={() => go("inicio")}>
          Explorar el catálogo <ArrowRight size={16} />
        </button>
      )}
    </>
  );
}
export function Results({ plan, id }) {
  const { reports, run, refresh, cart, completed } = useApp();
  const record = id ? reports.find((r) => r.id === id) : reports[0];
  if (!record)
    return (
      <Empty title="Completa tu primera evaluación">
        Con tus resultados podrás consultar recomendaciones y llevar el
        seguimiento de tus acciones.
      </Empty>
    );
  const { result: r, done } = record;
  const toggle = (i) =>
    run(async () => {
      await api("plan", {
        report: record.id,
        done: done.includes(i) ? done.filter((x) => x !== i) : [...done, i],
      });
      await refresh();
    });
  const more = cart.filter((k) => !completed(k));
  return (
    <>
      <Hero title={plan ? "Plan de evolución" : r.title}>
        {plan ? r.title : "Resultado de tu evaluación"} · {date(record.created)}
      </Hero>
      <div className="row wrap block">
        {plan ? (
          <select
            aria-label="Elegir reporte"
            value={record.id}
            onChange={(e) => go("planes/" + e.target.value)}
          >
            {reports.map((x) => (
              <option value={x.id} key={x.id}>
                {x.result.title}{" "}
                {x.result.attempt ? "· Intento " + x.result.attempt : ""}
              </option>
            ))}
          </select>
        ) : (
          <strong className="success">
            <CheckCircle2 size={19} /> Diagnóstico completado
          </strong>
        )}
        <Pdf id={record.id} />
      </div>
      <Outcome record={record} />
      <Followup key={record.id} record={record} />
      {plan ? (
        <>
          <section className="panel">
            <div className="row">
              <h2>Iniciativas prioritarias</h2>
              <strong>{done.length} de 3</strong>
            </div>
            <progress value={done.length} max={3} />
            {r.actions.map((a, i) => (
              <label className="task" key={i}>
                <input
                  type="checkbox"
                  checked={done.includes(i)}
                  onChange={() => toggle(i)}
                />
                <div>
                  <strong>
                    Día {(i + 1) * 30} · {(r.areas[i] || r.areas[0]).name}
                  </strong>
                  <p>{a}</p>
                </div>
              </label>
            ))}
          </section>
          <button
            className="link block"
            onClick={() => go("resultado/" + record.id)}
          >
            Ver diagnóstico <ArrowRight size={16} />
          </button>
        </>
      ) : (
        <>
          <div className="two">
            <div className="panel">
              <h2>Resumen ejecutivo</h2>
              <div className="ring" style={{ "--score": r.score + "%" }}>
                <b>
                  {r.score}
                  <small>/100</small>
                </b>
              </div>
              <h3 className="center">{r.level}</h3>
              <p>{r.summary}</p>
              <small>{r.source}</small>
            </div>
            <div className="panel">
              <h2>Resultados por dimensión</h2>
              {r.areas.map((a) => (
                <div key={a.name} className="score">
                  <div className="row">
                    <span>{a.name}</span>
                    <strong>{a.score}</strong>
                  </div>
                  <progress value={a.score} max={100} />
                </div>
              ))}
            </div>
          </div>
          <section className="panel block">
            <h2>Hallazgos clave</h2>
            <Breakdown result={r} />
            {r.findings.map((f, i) => (
              <p className="finding" key={i}>
                <Lightbulb size={21} />
                {f}
              </p>
            ))}
            <div className="row wrap">
              <button className="btn" onClick={() => go("planes/" + record.id)}>
                Ver plan de evolución <ArrowRight size={17} />
              </button>
              {!!more.length && (
                <button className="link" onClick={() => go("inicio")}>
                  Continuar con mi selección <ArrowRight size={16} />
                </button>
              )}
            </div>
          </section>
        </>
      )}
    </>
  );
}
