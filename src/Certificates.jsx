import React, { useState, useEffect } from "react";
import { api, useApp, go, date, Hero } from "./shared";
import {
  Award,
  Download,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  Search,
} from "lucide-react";
export function CertificateLink({ record }) {
  if (!record.result.certificate) return null;
  return (
    <a className="btn" href={"/api/certificates/" + record.id} download>
      <Download size={16} />
      Descargar certificado
    </a>
  );
}
export function Outcome({ record }) {
  const { completed, find } = useApp();
  const r = record.result;
  if (!r.passMark) return null;
  const last = completed(record.product);
  return (
    <section className="panel certification block">
      <div className="row wrap">
        <div>
          <strong className="purple">
            {r.passed ? "Certificado interno de B One" : "Intento " + r.attempt}
          </strong>
          <h2>
            {r.passed ? "Aprobaste" : "Aún no alcanzaste el mínimo"} · {r.score}
            /100
          </h2>
          <p>Mínimo de aprobación · {r.passMark}/100</p>
        </div>
        {r.passed ? (
          <CertificateLink record={record} />
        ) : last.id !== record.id ? (
          <button
            className="btn soft"
            onClick={() => go("resultado/" + last.id)}
          >
            Ver último intento
          </button>
        ) : find(record.product)?.passMark > 0 &&
          !find(record.product)?.archived ? (
          <button
            className="btn"
            onClick={() => go("evaluar/" + record.product)}
          >
            <RotateCcw size={16} />
            Volver a intentarlo
          </button>
        ) : null}
      </div>
      {r.certificate && (
        <a className="link" href={"#verificar/" + r.certificate.code}>
          Verificar certificado <ArrowRight size={15} />
        </a>
      )}
    </section>
  );
}
export function Certificates({ code }) {
  const { reports, user, login } = useApp();
  const [input, change] = useState(code || ""),
    [info, set] = useState(null),
    [error, warn] = useState("");
  const records = reports.filter((r) => r.result.certificate);
  useEffect(() => {
    let active = true;
    if (code) {
      if (!/^[0-9a-f-]{36}$/i.test(code)) {
        warn("Revisa el código de verificación.");
        return;
      }
      api("verify/" + code)
        .then((data) => {
          if (active) set(data);
        })
        .catch((e) => {
          if (active) warn(e.message);
        });
    }
    return () => {
      active = false;
    };
  }, [code]);
  function verify(e) {
    e.preventDefault();
    const value = input.trim().split("/").at(-1);
    if (!/^[0-9a-f-]{36}$/i.test(value)) {
      set(null);
      return warn("Revisa el código de verificación.");
    }
    warn("");
    go("verificar/" + value);
  }
  return (
    <>
      <Hero title={code ? "Verificar certificado" : "Certificados"}>
        Comprueba una aprobación emitida por B One con el código del documento.
      </Hero>
      <div className="panel block">
        <form onSubmit={verify}>
          <label htmlFor="serial">Código de verificación</label>
          <div className="check-code">
            <input
              required
              id="serial"
              value={input}
              onChange={(e) => change(e.target.value)}
              placeholder="Pega el código o el enlace del certificado"
            />
            <button className="btn">
              <Search size={17} />
              Verificar
            </button>
          </div>
        </form>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {info && (
          <div className="notice">
            <strong className="success">
              <CheckCircle2 size={18} />
              Certificado válido
            </strong>
            <h3>{info.title}</h3>
            <p>
              Titular · {info.initials} · Emitido el {info.issued}
            </p>
            <small>{info.code}</small>
          </div>
        )}
        <p>
          Estos certificados acreditan la aprobación de una evaluación interna
          de B One. No tienen acreditación académica ni profesional externa.
        </p>
      </div>
      <div className="panel">
        <div className="row wrap">
          <h2>Mis certificados</h2>
          <button className="link" onClick={() => go("certificables")}>
            Ver tests con certificado <ArrowRight size={16} />
          </button>
        </div>
        {!user ? (
          <button
            className="btn soft block"
            onClick={() => login({ path: "certificados" })}
          >
            Inicia sesión para ver tus certificados
          </button>
        ) : !records.length ? (
          <p>
            Cuando apruebes un test con certificado podrás descargarlo aquí.
          </p>
        ) : (
          records.map((record) => (
            <div className="entry" key={record.id}>
              <Award className="purple" />
              <div>
                <strong>{record.result.title}</strong>
                <p>
                  {date(record.created)} · {record.result.score}/100
                </p>
                <button
                  className="link"
                  onClick={() => go("resultado/" + record.id)}
                >
                  Ver resultado
                </button>
              </div>
              <CertificateLink record={record} />
            </div>
          ))
        )}
      </div>
    </>
  );
}
