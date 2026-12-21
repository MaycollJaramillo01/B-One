import React, { useEffect, useState } from "react";
import {
  useApp,
  Steps,
  Hero,
  SymbolIcon,
  Modal,
  api,
  money,
  go,
  Empty,
} from "./shared";
import {
  ArrowRight,
  Award,
  ArrowLeft,
  Clock3,
  Check,
  X,
  ShoppingBag,
  LockKeyhole,
  Bookmark,
  Wallet,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
export function Home({ group }) {
  const {
    catalog,
    user,
    query,
    cart,
    choose,
    login,
    completed,
    owned,
    search,
  } = useApp();
  const [category, filter] = useState(
      group === "generales"
        ? "Generales"
        : group === "certificables"
          ? "Con certificado"
          : "Todos",
    ),
    [info, detail] = useState(null);
  const selected = catalog
    .filter(
      (p) =>
        !p.archived &&
        cart.includes(p.id) &&
        !(
          category === "Con certificado" &&
          p.id === "dna" &&
          cart.length === 1
        ),
    )
    .sort((a, b) => Number(matches(b)) - Number(matches(a)));
  function matches(p) {
    return (
      category === "Todos" ||
      (category === "Generales"
        ? !p.price && !p.passMark
        : category === "Con certificado"
          ? !!p.passMark
          : p.category === category)
    );
  }
  function changeFilter(c) {
    filter(c);
    if (
      (c === "Generales" || c === "Con certificado") &&
      cart.length === 1 &&
      cart[0] === "dna" &&
      !completed("dna")
    )
      choose([]);
  }
  const cost = selected.reduce((n, p) => n + (owned(p.id) ? 0 : p.price), 0);
  const toggle = (id) =>
    choose(
      cart.includes(id)
        ? cart.filter((x) => x !== id)
        : category === "Con certificado" &&
            cart.length === 1 &&
            cart[0] === "dna"
          ? [id]
          : [...cart, id],
    );
  const list = catalog.filter(
    (p) =>
      !p.archived &&
      matches(p) &&
      (p.name + " " + p.description + " " + p.category)
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  function next() {
    const start = selected.find((p) => owned(p.id) && !completed(p.id));
    if (start) return go("evaluar/" + start.id);
    if (cost)
      return user ? go("comprar") : login({ path: "comprar", register: true });
    go("resultado/" + completed(selected[0].id).id);
  }
  const label =
    cost && !selected.some((p) => owned(p.id) && !completed(p.id))
      ? "Revisar compra"
      : selected.every((p) => completed(p.id)) && selected.length
        ? "Ver resultados"
        : selected.length === 1 && !selected[0].price
          ? "Iniciar test gratuito"
          : "Continuar";
  return (
    <>
      <Hero
        title={
          user ? "Hola, " + user.name.split(" ")[0] : "Bienvenido a B\u00a0One"
        }
      >
        Descubre cómo está tu organización y qué necesitas transformar para
        evolucionar.
      </Hero>
      <Steps />
      <div className="layout">
        <section className="catalog">
          <h2>¿Qué diagnósticos quieres realizar?</h2>
          <p>Elige uno o varios según los objetivos de tu organización.</p>
          <div className="filters">
            {[
              "Todos",
              "Generales",
              "Con certificado",
              ...new Set(
                catalog
                  .filter(
                    (p) =>
                      !p.archived &&
                      !p.passMark &&
                      p.price > 0 &&
                      !["Todos", "Generales", "Con certificado"].includes(
                        p.category,
                      ),
                  )
                  .map((p) => p.category),
              ),
            ].map((c) => (
              <button
                aria-pressed={c === category}
                key={c}
                onClick={() => changeFilter(c)}
              >
                {c === "Con certificado" && <Award size={15} />}
                {c}
                {c === "Todos"
                  ? " (" + catalog.filter((p) => !p.archived).length + ")"
                  : ""}
              </button>
            ))}
          </div>
          {category === "Con certificado" && (
            <p className="cert-note">
              Al aprobar recibirás un certificado interno de B One con código de
              verificación. Puedes repetir cada test hasta aprobar.
            </p>
          )}
          <div className="cards">
            {list.map((p) => (
              <article
                key={p.id}
                className={"card " + (cart.includes(p.id) ? "chosen" : "")}
              >
                <div className="row">
                  <SymbolIcon id={p.id} />
                  <button
                    className="select"
                    aria-label={"Seleccionar " + p.name}
                    aria-pressed={cart.includes(p.id)}
                    onClick={() => toggle(p.id)}
                  >
                    {cart.includes(p.id) && <Check size={14} strokeWidth={3} />}
                  </button>
                </div>
                <h3>{p.name}</h3>
                <p>{p.description}</p>
                {p.passMark > 0 && (
                  <small className="cert-line">
                    <Award size={16} />
                    Certificado · Mínimo {p.passMark}/100
                  </small>
                )}
                <div className="row foot">
                  <span className={!p.price || owned(p.id) ? "free" : ""}>
                    {completed(p.id)
                      ? completed(p.id).result.passed === false
                        ? "Por reforzar"
                        : "Completado"
                      : owned(p.id) && p.price
                        ? "Disponible"
                        : money(p.price)}
                  </span>
                  {!p.price && (p.passMark || p.category === "Generales") ? (
                    <button
                      className="link"
                      onClick={() =>
                        go(
                          completed(p.id)
                            ? "resultado/" + completed(p.id).id
                            : "evaluar/" + p.id,
                        )
                      }
                    >
                      {completed(p.id) ? "Resultado" : "Empezar"}{" "}
                      <ArrowRight size={14} />
                    </button>
                  ) : (
                    <button className="link" onClick={() => detail(p)}>
                      Ver más <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          {!list.length && (
            <div className="panel">
              <h3>No encontramos coincidencias</h3>
              <button
                className="link"
                onClick={() => {
                  filter("Todos");
                  search("");
                }}
              >
                Restablecer filtros
              </button>
            </div>
          )}
        </section>
        <section className="basket">
          <div className="row">
            <h3>
              Tu selección <span>{selected.length}</span>
            </h3>
            {selected.length > 0 && (
              <button className="link subtle" onClick={() => choose([])}>
                Limpiar
              </button>
            )}
          </div>
          <div className="items">
            {selected.map((p) => (
              <div className="item" key={p.id}>
                <SymbolIcon id={p.id} />
                <strong>{p.name}</strong>
                <button
                  className="icon"
                  aria-label={"Quitar " + p.name}
                  onClick={() => toggle(p.id)}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
            {!selected.length && <p>Selecciona un diagnóstico para empezar.</p>}
          </div>
          <div className="summary">
            <div>
              <Clock3 size={18} />
              Tiempo estimado{" "}
              <strong>
                {selected.reduce(
                  (n, p) => n + (completed(p.id) ? 0 : p.minutes),
                  0,
                )}{" "}
                min
              </strong>
            </div>
            <div>
              <Wallet size={18} />
              Total <strong>{selected.length ? money(cost) : "—"}</strong>
            </div>
          </div>
          <button
            className="btn full"
            disabled={!selected.length}
            onClick={next}
          >
            {label}
            <ArrowRight size={18} />
          </button>
          {!user && !cost ? (
            <small>
              <LockKeyhole size={13} /> Sin registro previo
            </small>
          ) : (
            <small>
              <ShieldCheck size={14} /> Acceso personal y seguro
            </small>
          )}
        </section>
      </div>
      {selected.length > 0 && (
        <div className="mobile-cart">
          <button
            className="link"
            onClick={() =>
              document
                .querySelector(".basket")
                .scrollIntoView({ block: "center" })
            }
          >
            <ShoppingBag size={18} />
            {selected.length} · {money(cost)}
          </button>
          <button className="btn" onClick={next}>
            {label}
            <ArrowRight size={16} />
          </button>
        </div>
      )}
      {info && (
        <Modal close={() => detail(null)}>
          <SymbolIcon id={info.id} />
          <h2>{info.name}</h2>
          <p>{info.description}</p>
          <p>
            {info.passMark > 0
              ? "Certificado desde " + info.passMark + "/100 · "
              : ""}
            {info.count} preguntas · {info.minutes} min · {money(info.price)}
          </p>
          <p>
            Recibirás una puntuación por dimensión, un resumen ejecutivo y tres
            iniciativas para los próximos 90 días.
          </p>
          <button
            className="btn full"
            onClick={() => {
              detail(null);
              if (completed(info.id)) go("resultado/" + completed(info.id).id);
              else if (owned(info.id)) go("evaluar/" + info.id);
              else toggle(info.id);
            }}
          >
            {completed(info.id)
              ? "Ver resultado"
              : owned(info.id)
                ? "Empezar ahora"
                : cart.includes(info.id)
                  ? "Quitar de la selección"
                  : "Añadir a la selección"}{" "}
            <ArrowRight size={17} />
          </button>
        </Modal>
      )}
    </>
  );
}

export function Quiz({ id }) {
  const { user, find, run, refresh, login, busy, completed, choose, cart } =
    useApp();
  const p = find(id),
    key = "draft-" + (user?.id || "guest") + id + "-" + p.revision;
  const [qs, set] = useState([]),
    [answers, answer] = useState(() =>
      JSON.parse(sessionStorage.getItem(key) || "[]"),
    ),
    [i, jump] = useState(Math.min(answers.length, p.count - 1)),
    [submitting, send] = useState(false);
  useEffect(() => {
    if (completed(id) && !(p.passMark && completed(id).result.passed === false))
      go("resultado/" + completed(id).id);
    else run(async () => set(await api("questions/" + id)));
  }, [id]);
  function finish() {
    if (i < qs.length - 1) return jump(i + 1);
    const submit = async () => {
      send(true);
      try {
        const r = await api("reports", {
          product: id,
          answers,
          revision: p.revision,
          retry: completed(id)?.id,
        });
        await refresh();
        sessionStorage.removeItem(key);
        choose(cart.filter((k) => k !== id));
        go("resultado/" + r.id);
      } finally {
        send(false);
      }
    };
    if (!user) return login({ register: true, after: submit });
    run(submit);
  }
  if (!qs.length)
    return (
      <div className="loading">
        {busy ? (
          "Cargando preguntas…"
        ) : (
          <button onClick={() => location.reload()}>Reintentar</button>
        )}
      </div>
    );
  return (
    <>
      <Hero title={p.name}>
        {p.passMark
          ? "Test con certificado interno · " +
            p.count +
            " preguntas · Mínimo de aprobación " +
            p.passMark +
            "/100"
          : p.description}
      </Hero>
      <Steps
        step={submitting ? 2 : 1}
        labels={["Preguntas", "Análisis", "Resultados"]}
      />
      {submitting ? (
        <div className="panel empty">
          <LoaderCircle className="spin" />
          <h2>Analizando tus respuestas…</h2>
          <p>Estamos preparando tu plan de evolución.</p>
        </div>
      ) : (
        <div className="split">
          <section className="panel">
            <div className="row">
              <strong className="purple">
                Pregunta {i + 1} de {qs.length}
              </strong>
              <span>{qs[i].area}</span>
            </div>
            <progress value={i + 1} max={qs.length} />
            <h2>{qs[i].text}</h2>
            <p>
              {p.passMark
                ? "Elige la respuesta correcta."
                : qs[i].options[0] === "Nunca"
                  ? "¿Con qué frecuencia ocurre en tu organización?"
                  : "Selecciona la opción que mejor describe tu situación."}
            </p>
            <div className="options">
              {qs[i].options.map((value, n) => (
                <label key={n}>
                  <input
                    type="radio"
                    name="response"
                    checked={answers[i] === n}
                    onChange={() => {
                      const a = [...answers];
                      a[i] = n;
                      answer(a);
                      sessionStorage.setItem(key, JSON.stringify(a));
                    }}
                  />
                  {value}
                </label>
              ))}
            </div>
            <div className="row">
              <button
                className="link"
                onClick={() => (i ? jump(i - 1) : go("inicio"))}
              >
                <ArrowLeft size={16} /> Volver
              </button>
              <button
                className="btn"
                disabled={answers[i] === undefined || busy}
                onClick={finish}
              >
                {i === qs.length - 1 ? "Finalizar" : "Siguiente"}{" "}
                <ArrowRight size={16} />
              </button>
            </div>
          </section>
          <section className="panel tint">
            <SymbolIcon id={id} />
            <h3>Tu avance</h3>
            <div
              className="ring"
              style={{
                "--score": Math.round((answers.length / qs.length) * 100) + "%",
              }}
            >
              <b>{Math.round((answers.length / qs.length) * 100)}%</b>
            </div>
            <p>
              Tus respuestas quedan guardadas en esta pestaña hasta que termines
              o cierres la sesión.
            </p>
            <button className="link" onClick={() => go("inicio")}>
              <Bookmark size={17} />
              Continuar después
            </button>
          </section>
        </div>
      )}
    </>
  );
}

export function Checkout() {
  const { catalog, cart, choose, owned, gateway, run, notify, refresh, busy } =
    useApp();
  const [order, set] = useState(null);
  const items = catalog.filter(
      (p) => !p.archived && cart.includes(p.id) && !owned(p.id),
    ),
    amount = items.reduce((n, p) => n + p.price, 0);
  const buy = () =>
    run(async () => {
      const o = await api("orders", { items: items.map((p) => p.id), amount });
      if (o.url) location.assign(o.url);
      else set(o.id);
    });
  const simulate = (status) =>
    run(async () => {
      await api("simulate", { order, status });
      await refresh();
      set(null);
      if (status === "APPROVED") {
        choose([]);
        go("diagnosticos");
      } else notify("Pago rechazado. Puedes volver a intentarlo.");
    });
  if (!items.length)
    return (
      <Empty title="No hay pagos pendientes">
        Encontrarás tus compras en Mis diagnósticos.
      </Empty>
    );
  return (
    <section className="panel narrow">
      <ShoppingBag className="purple" />
      <h2>{order ? "Simular pago local" : "Revisa tu compra"}</h2>
      <p>
        Incluye una evaluación, su reporte y el plan de acción por diagnóstico.
      </p>
      {items.map((p) => (
        <div className="entry" key={p.id}>
          <SymbolIcon id={p.id} />
          <strong>{p.name}</strong>
          <span>{money(p.price)}</span>
        </div>
      ))}
      <div className="row block">
        <h3>Total</h3>
        <h3>{money(amount)}</h3>
      </div>
      <p>
        {gateway === "local"
          ? "Modo de prueba. No se realizará ningún cobro."
          : gateway === "sandbox"
            ? "Wompi en modo de prueba. Usa únicamente datos de prueba."
            : gateway === "off"
              ? "La pasarela aún no está configurada."
              : "El pago se procesa en Wompi."}
      </p>
      {order ? (
        <div className="row">
          <button className="link" onClick={() => simulate("DECLINED")}>
            Rechazar pago
          </button>
          <button className="btn" onClick={() => simulate("APPROVED")}>
            Aprobar pago
          </button>
        </div>
      ) : (
        <div className="row">
          <button className="link" onClick={() => go("inicio")}>
            Volver
          </button>
          <button
            className="btn"
            disabled={busy || gateway === "off"}
            onClick={buy}
          >
            {gateway === "local" ? "Simular compra" : "Ir a Wompi"}{" "}
            <ArrowRight size={17} />
          </button>
        </div>
      )}
    </section>
  );
}
