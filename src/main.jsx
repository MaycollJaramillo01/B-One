import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/dm-sans/index.css";
import "./style.css";
import {
  House,
  Award,
  ClipboardList,
  ChartNoAxesColumn,
  Zap,
  FileChartColumn,
  Building2,
  Settings,
  CircleHelp,
  Search,
  Menu,
  ChevronDown,
  X,
  ArrowRight,
  ShieldCheck,
  UserRound,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Context, go, api, Modal } from "./shared";
import { Home, Quiz, Checkout } from "./shop";
import { Login, Profile, Help, Account, Admin } from "./account";
import { Results, Library } from "./reports";

import { Certificates } from "./Certificates";
import { Builder } from "./Builder";
const nav = [
  ["inicio", House, "Inicio"],
  ["diagnosticos", ChartNoAxesColumn, "Mis diagnósticos"],
  ["planes", Zap, "Planes de evolución"],
  ["reportes", FileChartColumn, "Mis reportes"],
  ["certificados", Award, "Certificados"],
  ["organizacion", Building2, "Mi organización"],
  ["cuenta", Settings, "Configuración"],
  ["ayuda", CircleHelp, "Ayuda y contacto"],
];
function App() {
  const [state, set] = useState(null),
    [route, routeTo] = useState(location.hash.slice(1) || "inicio"),
    [busy, waiting] = useState(false),
    [error, err] = useState(""),
    [msg, notify] = useState(""),
    [drawer, toggle] = useState(false),
    [query, search] = useState(""),
    [auth, login] = useState(null),
    [cart, choose] = useState(() =>
      JSON.parse(sessionStorage.cart || '["dna"]'),
    );
  const [page, param] = route.split("/");
  async function refresh() {
    const s = await api("state");
    set(s);
    return s;
  }
  async function run(fn) {
    if (busy) return;
    waiting(true);
    err("");
    notify("");
    try {
      await fn();
    } catch (e) {
      err(e.message);
    } finally {
      waiting(false);
    }
  }
  useEffect(() => {
    sessionStorage.cart = JSON.stringify(cart);
  }, [cart]);
  useEffect(() => {
    run(async () => {
      const s = await refresh();
      if (location.pathname === "/pago") {
        const id = new URLSearchParams(location.search).get("id");
        history.replaceState(null, "", "/#diagnosticos");
        routeTo("diagnosticos");
        if (id && s.user) {
          const order = await api("reconcile", { id });
          await refresh();
          if (order.status === "APPROVED") {
            choose([]);
            notify("Pago confirmado. Tus diagnósticos están disponibles.");
          } else notify("Revisa el estado del pago en tu cuenta.");
        }
      }
    });
    const change = () => {
      routeTo(location.hash.slice(1) || "inicio");
      toggle(false);
      window.scrollTo(0, 0);
      err("");
      if (!location.hash.startsWith("#inicio")) search("");
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    if (msg) {
      const t = setTimeout(() => notify(""), 6000);
      return () => clearTimeout(t);
    }
  }, [msg]);
  if (!state)
    return (
      <div className="loading">
        {error ? (
          <>
            <p>{error}</p>
            <button onClick={() => location.reload()}>Reintentar</button>
          </>
        ) : (
          <LoaderCircle className="spin" />
        )}
      </div>
    );
  const { user, catalog, orders, reports } = state;
  const find = (id) => catalog.find((p) => p.id === id);
  const owned = (id) =>
    find(id)?.price === 0 ||
    orders.some((o) => o.status === "APPROVED" && o.items.includes(id));
  const completed = (id) => reports.find((r) => r.product === id);
  function logout() {
    run(async () => {
      await api("logout", {});
      sessionStorage.clear();
      history.replaceState(null, "", "/");
      location.reload();
    });
  }
  function open(path) {
    toggle(false);
    if (
      !user &&
      ![
        "inicio",
        "ayuda",
        "certificados",
        "certificables",
        "generales",
      ].includes(path)
    )
      login({ path });
    else go(path);
  }
  const links = user?.admin
    ? [
        ...nav,
        ["tests", ClipboardList, "Crear tests"],
        ["admin", ShieldCheck, "Administración"],
      ]
    : nav;
  const context = {
    ...state,
    refresh,
    run,
    busy,
    notify,
    login,
    cart,
    choose,
    query,
    search,
    find,
    owned,
    completed,
    logout,
    error,
    err,
  };
  const view = () => {
    if (page === "certificados" || page === "verificar")
      return <Certificates key={route} code={param} />;
    if (["inicio", "generales", "certificables"].includes(page))
      return <Home key={page} group={page} />;
    if (page === "ayuda") return <Help />;
    if (page === "evaluar" && find(param) && owned(param))
      return <Quiz key={param} id={param} />;
    if (!user)
      return (
        <div className="panel narrow">
          <Login config={{ path: route }} />
        </div>
      );
    if (page === "comprar") return <Checkout />;
    if (page === "organizacion") return <Profile />;
    if (page === "cuenta") return <Account />;
    if (page === "tests" && user.admin) return <Builder />;
    if (page === "admin" && user.admin) return <Admin />;
    if (["planes", "resultado"].includes(page))
      return <Results plan={page === "planes"} id={param} />;
    return <Library reportsOnly={page === "reportes"} />;
  };
  return (
    <Context.Provider value={context}>
      {drawer && (
        <button
          aria-label="Cerrar menú"
          className="veil"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={drawer ? "open" : ""}>
        <a className="brand" href="#inicio" onClick={() => toggle(false)}>
          <img src="/logo.svg" alt="" />
          <span>
            B One<small>by Butterfly</small>
          </span>
        </a>
        <nav>
          {links.map(([key, Icon, label]) => (
            <button
              key={key}
              className={
                page === key ||
                (key === "inicio" &&
                  ["generales", "certificables"].includes(page)) ||
                (key === "certificados" && page === "verificar") ||
                (["evaluar", "resultado", "comprar"].includes(page) &&
                  key === "diagnosticos")
                  ? "active"
                  : ""
              }
              onClick={() => open(key)}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </nav>
        <div className="promo">
          <h3>Evoluciona con propósito</h3>
          <p>Descubre cómo convertir tus resultados en acciones.</p>
          <button onClick={() => open("ayuda")}>
            Conoce más <ArrowRight size={15} />
          </button>
        </div>
      </aside>
      <main>
        <header>
          <button
            className="hamb icon"
            aria-label="Abrir menú"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <img className="mobile-logo" src="/logo.svg" width="36" alt="B One" />
          <label className="search">
            <Search size={19} />
            <input
              type="search"
              aria-label="Buscar diagnósticos"
              placeholder={
                window.innerWidth < 540 ? "Buscar..." : "Buscar diagnósticos..."
              }
              value={query}
              onChange={(e) => {
                search(e.target.value);
                if (page !== "inicio") go("inicio");
              }}
            />
          </label>
          <button
            className="icon help"
            onClick={() => go("ayuda")}
            aria-label="Ayuda"
          >
            <CircleHelp size={21} />
          </button>
          {user ? (
            <button className="identity" onClick={() => go("cuenta")}>
              <b>
                {user.name
                  .split(" ")
                  .slice(0, 2)
                  .map((s) => s[0])
                  .join("")}
              </b>
              <span>
                {user.name}
                <small>
                  {user.admin
                    ? "Administrador"
                    : user.profile.role || "Mi cuenta"}
                </small>
              </span>
              <ChevronDown size={16} />
            </button>
          ) : (
            <button className="sign" onClick={() => login({})}>
              <UserRound size={18} />
              Iniciar sesión
            </button>
          )}
        </header>
        <div className="content" key={route}>
          {view()}
        </div>
      </main>
      {auth && (
        <Modal
          close={() => {
            login(null);
            err("");
          }}
        >
          <Login config={auth} />
        </Modal>
      )}
      {(error || msg) && !auth && (
        <div role="alert" className={"toast " + (error ? "warn" : "")}>
          <span>{error ? <AlertCircle /> : <CheckCircle2 />}</span>
          {error || msg}
          <button
            className="icon"
            aria-label="Cerrar aviso"
            onClick={() => {
              err("");
              notify("");
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {busy && (
        <div className="working">
          <LoaderCircle className="spin" />
        </div>
      )}
    </Context.Provider>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
