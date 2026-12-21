import { CertificateLink } from "./Certificates";
import { Followup, Breakdown } from "./Followup";
import React, { useEffect, useState } from "react";
import {
  useApp,
  go,
  api,
  Hero,
  Steps,
  SymbolIcon,
  Pdf,
  money,
  date,
  status,
} from "./shared";
import { ArrowRight, ArrowLeft, Building2, LogOut, Send } from "lucide-react";

export function Login({ config }) {
  const { login, refresh, run, busy, error, err, choose } = useApp();
  const [register, swap] = useState(!!config.register),
    [policy, show] = useState(false);
  function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    run(async () => {
      await api(register ? "register" : "login", {
        ...data,
        consent: !!data.consent,
      });
      const state = await refresh();
      login(null);
      if (config.after) await config.after();
      else if (config.path) go(config.path);
      else if (state.reports.length) {
        choose([]);
        go("diagnosticos");
      }
    });
  }
  return (
    <form onSubmit={submit}>
      <img width="44" src="/logo.svg" alt="B One" />
      <h2>{register ? "Crea tu cuenta" : "Inicia sesión"}</h2>
      <p>
        {config.after
          ? "Completaste el test. Accede para guardar tu evaluación y ver el resultado."
          : register
            ? "Guarda tus diagnósticos y accede a los reportes de tu organización."
            : "Accede a tus diagnósticos y planes de evolución."}
      </p>
      {register && (
        <label>
          Nombre completo
          <input
            required
            name="name"
            minLength={2}
            maxLength={90}
            autoComplete="name"
          />
        </label>
      )}
      <label>
        Correo electrónico
        <input type="email" required name="email" autoComplete="email" />
      </label>
      <label>
        Contraseña
        <input
          type="password"
          required
          name="password"
          autoComplete={register ? "new-password" : "current-password"}
          minLength={10}
          maxLength={128}
          placeholder="Mínimo 10 caracteres"
        />
      </label>
      {register && (
        <>
          <label className="consent">
            <input type="checkbox" name="consent" required />
            Acepto las condiciones de uso y el tratamiento de datos.
          </label>
          <button className="link" type="button" onClick={() => show(!policy)}>
            Consultar condiciones
          </button>
          {policy && (
            <div className="notice">
              B One utiliza los datos de la cuenta para guardar respuestas,
              gestionar compras y elaborar reportes. Los diagnósticos pueden
              enviar preguntas, criterios y puntuaciones a un proveedor de IA.
              Las notas de seguimiento se procesan en el servidor de B One y son
              visibles para su equipo. Los resultados son orientativos. Para
              solicitar cambios o la eliminación de datos, usa Ayuda y contacto.
            </div>
          )}
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button disabled={busy} className="btn full block">
        {register ? "Crear cuenta" : "Iniciar sesión"}
        <ArrowRight size={17} />
      </button>
      <button
        type="button"
        className="link center"
        onClick={() => {
          swap(!register);
          err("");
        }}
      >
        {register ? "Ya tengo cuenta" : "Crear una cuenta"}
      </button>
    </form>
  );
}
const fields = {
  company: "Nombre de la empresa",
  sector: "Sector económico",
  country: "País",
  city: "Ciudad",
  employees: "Número de empleados",
  year: "Año de constitución",
  role: "Tu cargo",
  areas: "Áreas y estructura",
  processes: "Procesos clave",
  goals: "Objetivos y retos",
};
const long = {
  areas: "¿Cómo se distribuyen las responsabilidades entre tus equipos?",
  processes:
    "¿Qué procesos son esenciales para entregar tu producto o servicio?",
  goals: "¿Qué te gustaría lograr en los próximos 12 meses y qué te lo impide?",
};
function Summary({ profile }) {
  return (
    <dl>
      {Object.entries(fields).map(([k, label]) => (
        <div key={k}>
          <dt>{label}</dt>
          <dd>{profile[k] || "Sin completar"}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Profile() {
  const { user, run, refresh, notify, busy } = useApp();
  const [data, set] = useState({
      country: "Colombia",
      year: "",
      role: "",
      areas: "",
      goals: "",
      processes: "",
      ...user.profile,
    }),
    [step, jump] = useState(0);
  const labels = [
    "Información general",
    "Áreas y estructura",
    "Procesos clave",
    "Objetivos y retos",
    "Confirmación",
  ];
  function submit(e) {
    e.preventDefault();
    if (step < 4) {
      jump(step + 1);
      return;
    }
    run(async () => {
      await api("profile", data);
      await refresh();
      notify("Perfil actualizado.");
      jump(0);
    });
  }
  return (
    <>
      <Hero title="Mi organización">
        Completa el perfil de tu empresa para mantener la información al día.
      </Hero>
      <Steps step={step + 1} labels={labels} />
      <div className="split">
        <form className="panel" onSubmit={submit}>
          <h2>{labels[step]}</h2>
          {step === 4 ? (
            <Summary profile={data} />
          ) : (
            <div className={step === 0 ? "formgrid" : ""}>
              {(step === 0
                ? Object.keys(fields).slice(0, 7)
                : [Object.keys(long)[step - 1]]
              ).map((k) => {
                const props = {
                  name: k,
                  value: data[k] || "",
                  onChange: (e) => set({ ...data, [k]: e.target.value }),
                };
                const required = !["year", "role"].includes(k);
                return (
                  <label key={k}>
                    {fields[k]}
                    {required && !long[k] ? " *" : ""}
                    {long[k] ? (
                      <textarea
                        {...props}
                        rows={7}
                        maxLength={650}
                        placeholder={long[k]}
                      />
                    ) : (
                      <input
                        {...props}
                        required={required}
                        type={
                          ["employees", "year"].includes(k) ? "number" : "text"
                        }
                        min={k === "year" ? 1000 : 1}
                        max={
                          k === "year" ? new Date().getFullYear() : 100000000
                        }
                        minLength={2}
                        maxLength={90}
                      />
                    )}
                  </label>
                );
              })}
            </div>
          )}
          <div className="row block">
            <button
              className="link"
              type="button"
              onClick={() => (step ? jump(step - 1) : go("inicio"))}
            >
              <ArrowLeft size={16} />
              Volver
            </button>
            <button className="btn" disabled={busy}>
              {step < 4 ? "Siguiente" : "Guardar perfil"}
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
        <div className="panel tint">
          <Building2 className="purple" />
          <h3>Tu perfil empresarial</h3>
          <p>
            Los campos marcados con * son obligatorios. Podrás volver y editar
            esta información desde tu cuenta.
          </p>
          <p>Evita incluir datos personales de empleados o clientes.</p>
        </div>
      </div>
    </>
  );
}
export function Help() {
  const { user, run, busy } = useApp();
  const [receipt, set] = useState("");
  function submit(e) {
    e.preventDefault();
    const form = e.target;
    run(async () => {
      const r = await api("contact", Object.fromEntries(new FormData(form)));
      set(
        r.sent
          ? "Consulta enviada por correo."
          : "Consulta guardada en el panel de B One. El envío por correo está pendiente.",
      );
      form.reset();
    });
  }
  return (
    <>
      <Hero title="Ayuda y contacto">
        Encuentra respuestas o escribe al equipo de B One.
      </Hero>
      <div className="two block">
        <section className="panel">
          <h2>Preguntas frecuentes</h2>
          {[
            [
              "¿Cómo empiezo?",
              "En Inicio, selecciona Organizational DNA Scan. Responde el test gratuito y crea tu cuenta al finalizar para ver el reporte.",
            ],
            [
              "¿Qué incluye un diagnóstico?",
              "Los tests generales incluyen una evaluación por cuenta. Los tests con certificado se pueden repetir hasta aprobar. Todos incluyen resultados por dimensión, tres acciones y un PDF.",
            ],
            [
              "¿Cómo se calcula la puntuación?",
              "Las respuestas valen entre 0 y 100 puntos. Multiplicamos cada puntuación por el peso asignado y dividimos la suma por el peso total. Puedes ver el cálculo en tu resultado.",
            ],
            [
              "¿Dónde encuentro mis compras?",
              "En Mis diagnósticos puedes iniciar cada evaluación aprobada. En Configuración puedes consultar el estado de los pagos.",
            ],
            [
              "¿Cómo uso el plan de evolución?",
              "Abre Planes de evolución después de una evaluación. Elige tu reporte y marca cada iniciativa al completarla.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
        <form className="panel" onSubmit={submit}>
          <h2>Escríbenos</h2>
          <label>
            Nombre
            <input
              name="name"
              required
              minLength={2}
              defaultValue={user?.name}
            />
          </label>
          <label>
            Correo electrónico
            <input
              name="email"
              type="email"
              required
              defaultValue={user?.email}
            />
          </label>
          <label>
            Mensaje
            <textarea
              name="body"
              rows={4}
              required
              minLength={10}
              maxLength={2500}
            />
          </label>
          <button className="btn block" disabled={busy}>
            Enviar mensaje <Send size={16} />
          </button>
          {receipt && (
            <p role="status" className="notice">
              {receipt}
            </p>
          )}
        </form>
      </div>
    </>
  );
}
function Order({ order: o }) {
  const { find } = useApp();
  return (
    <div className="entry">
      <div>
        <strong>{o.items.map((id) => find(id)?.name).join(", ")}</strong>
        <small>
          {date(o.created)} · {o.provider} · {o.id}
        </small>
      </div>
      <span>
        {money(o.amount)} · {status[o.status]}
      </span>
    </div>
  );
}
export function Account() {
  const { user, orders, logout, run, refresh, notify } = useApp();
  return (
    <>
      <h1>Configuración</h1>
      <section className="panel block">
        <div className="row wrap">
          <div>
            <h2>{user.name}</h2>
            <p>{user.email}</p>
          </div>
          <button className="btn soft" onClick={logout}>
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </div>
        <button className="link" onClick={() => go("organizacion")}>
          Editar perfil empresarial <ArrowRight size={16} />
        </button>
      </section>
      <details className="panel block">
        <summary>Cambiar contraseña</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            run(async () => {
              await api("password", Object.fromEntries(new FormData(form)));
              form.reset();
              notify("Contraseña actualizada. Se cerraron las demás sesiones.");
            });
          }}
        >
          <label>
            Contraseña actual
            <input
              type="password"
              name="current"
              required
              autoComplete="current-password"
            />
          </label>
          <label>
            Nueva contraseña
            <input
              type="password"
              name="replacement"
              minLength={10}
              maxLength={128}
              required
              autoComplete="new-password"
              placeholder="Mínimo 10 caracteres"
            />
          </label>
          <button className="btn block">Guardar contraseña</button>
        </form>
      </details>
      <section className="panel">
        <div className="row wrap">
          <h2>Historial de pagos</h2>
          <button
            className="link"
            onClick={() =>
              run(async () => {
                await refresh();
                notify("Historial actualizado.");
              })
            }
          >
            Actualizar
          </button>
        </div>
        {orders.length ? (
          orders.map((o) => <Order order={o} key={o.id} />)
        ) : (
          <p>Todavía no hay compras en tu cuenta.</p>
        )}
      </section>
    </>
  );
}
export function Admin() {
  const { run } = useApp();
  const [db, set] = useState(null),
    [tab, pick] = useState("clients"),
    [query, search] = useState("");
  const load = async () => set(await api("admin"));
  useEffect(() => {
    run(load);
  }, []);
  if (!db)
    return (
      <button className="link" onClick={() => run(load)}>
        Cargar datos
      </button>
    );
  const groups = {
    clients: "Clientes",
    orders: "Compras",
    reports: "Resultados",
    cases: "Casos pendientes",
    messages: "Consultas",
  };
  const data = {
    ...db,
    cases: db.reports.filter((r) => r.timeline.at(-1)?.review),
  };
  const list = data[tab]
    .map((row) => ({
      ...row,
      client: db.clients.find((c) => c.id === row.owner),
    }))
    .filter((r) =>
      JSON.stringify(r).toLowerCase().includes(query.toLowerCase()),
    );
  return (
    <>
      <div className="row wrap">
        <h1>Administración</h1>
        <button className="btn" onClick={() => go("tests")}>
          Crear y editar tests
        </button>
        <button className="link" onClick={() => run(load)}>
          Actualizar
        </button>
      </div>
      <div className="filters">
        {Object.entries(groups).map(([k, v]) => (
          <button
            key={k}
            aria-pressed={tab === k}
            onClick={() => {
              pick(k);
              search("");
            }}
          >
            {v} ({data[k].length})
          </button>
        ))}
      </div>
      <div className="panel">
        <input
          type="search"
          placeholder="Buscar en esta sección"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {!list.length && <p>Sin registros.</p>}
        {list.map((r) => (
          <details key={r.id}>
            <summary>
              {r.name || r.client?.name} · {r.email || r.client?.email} ·{" "}
              {date(r.created)}{" "}
              {r.result &&
                " · " + r.result.title + " · " + r.result.score + "/100"}{" "}
              {r.status && " · " + status[r.status]}
              {r.active === false && " · Suspendido"}
            </summary>
            {tab === "clients" && (
              <>
                <Summary profile={r.profile} />
                {r.admin ? (
                  <p>Administrador</p>
                ) : (
                  <button
                    className="btn soft"
                    onClick={() => {
                      if (confirm("¿Cambiar el acceso de " + r.email + "?"))
                        run(async () => {
                          await api("admin/access", { id: r.id });
                          await load();
                        });
                    }}
                  >
                    {r.active ? "Suspender acceso" : "Restablecer acceso"}
                  </button>
                )}
              </>
            )}
            {tab === "orders" && <Order order={r} />}
            {(tab === "reports" || tab === "cases") && (
              <>
                <p>{r.result.summary}</p>
                <Followup record={r} onRespond={load} />
                <Breakdown result={r.result} />
                <CertificateLink record={r} /> <Pdf id={r.id} />
              </>
            )}
            {tab === "messages" && (
              <>
                <p>{r.body}</p>
                <small>
                  {r.sent ? "Enviado por correo" : "Pendiente de correo"}
                </small>
                <a className="link" href={"mailto:" + r.email}>
                  Responder
                </a>
              </>
            )}
          </details>
        ))}
      </div>
    </>
  );
}
