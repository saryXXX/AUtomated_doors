import { StrictMode, Suspense, lazy, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, NavLink, Outlet, RouterProvider, useLocation } from "react-router-dom";
import { Activity, Boxes, Cpu, Inbox, LogOut, Menu, Repeat, Rocket, ScrollText, UserRound, Users, X } from "lucide-react";
import { can, type Role } from "./api";
import { useData } from "./useData";
import { Logo, SessionGate, useSession } from "./session";
import { lang, setLang, useT } from "./i18n";
import "./admin.css";

const Overview = lazy(() => import("./pages/Overview"));
const Requests = lazy(() => import("./pages/Requests"));
const RequestView = lazy(() => import("./pages/RequestView"));
const Products = lazy(() => import("./pages/Products"));
const ProductEdit = lazy(() => import("./pages/ProductEdit"));
const Publish = lazy(() => import("./pages/Publish"));
const UsersPage = lazy(() => import("./pages/Users"));
const Agents = lazy(() => import("./pages/Agents"));
const Audit = lazy(() => import("./pages/Audit"));
const Visitors = lazy(() => import("./pages/Visitors"));
const VisitorView = lazy(() => import("./pages/VisitorView"));
const Account = lazy(() => import("./pages/Account"));

/** label: key under nav. in common.json */
const NAV: { to: string; label: string; icon: typeof Activity; role: Role }[] = [
  { to: "/", label: "visits", icon: Activity, role: "viewer" },
  { to: "/requests", label: "requests", icon: Inbox, role: "editor" },
  { to: "/visitors", label: "returning", icon: Repeat, role: "admin" },
  { to: "/products", label: "products", icon: Boxes, role: "viewer" },
  { to: "/publish", label: "publish", icon: Rocket, role: "viewer" },
  { to: "/users", label: "people", icon: Users, role: "admin" },
  { to: "/agents", label: "agents", icon: Cpu, role: "admin" },
  { to: "/audit", label: "audit", icon: ScrollText, role: "admin" },
];
const other = lang === "fr" ? "en" : "fr";

function Missing() {
  const { t } = useT("common");
  return <p>{t("shell.notFound")}</p>;
}

function Shell() {
  const { me, signOut } = useSession();
  const { t } = useT("common");
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  // New requests waiting, checked every minute while the dashboard is in view.
  const { data: waiting, reload } = useData<{ new: number }>(can(me, "editor") ? "/api/requests/count" : null, { every: 60_000 });
  useEffect(() => void reload(), [pathname, reload]);
  useEffect(() => {
    const again = () => void reload();
    window.addEventListener("gaap:requests", again);
    return () => window.removeEventListener("gaap:requests", again);
  }, [reload]);
  return (
    <div className="shell">
      <header className="topbar">
        <span className="brand"><Logo /> GAAP</span>
        <button className="btn btn-quiet" aria-expanded={open} aria-controls="side" onClick={() => setOpen((o) => !o)}>
          {open ? <X aria-hidden /> : <Menu aria-hidden />}<span className="sr-only">{t("shell.menu")}</span>
        </button>
      </header>
      <aside id="side" className={`side ${open ? "is-open" : ""}`}>
        <span className="brand"><Logo /> {t("brand")}</span>
        <nav aria-label={t("nav.label")}>
          {NAV.filter((n) => can(me, n.role)).map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"}>
              <Icon aria-hidden /> {t(`nav.${label}`)}
              {to === "/requests" && !!waiting?.new && <span className="nav-count tnum" aria-label={t("nav.newCount", { count: waiting.new })}>{waiting.new}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <NavLink to="/account" className="row" style={{ textDecoration: "none" }}><UserRound size={16} aria-hidden /> {me.name}</NavLink>
          <span className="soft">{t(`roles.${me.role}`)}</span>
          <a href={lang === "en" ? "/en/" : "/"} className="soft">{t("shell.openSite")}</a>
          <button className="btn btn-ghost btn-small" onClick={signOut}><LogOut aria-hidden /> {t("shell.signOut")}</button>
          <button className="btn btn-ghost btn-small" lang={other} onClick={() => setLang(other)} aria-label={t("lang.switchLabel")}>{t("lang.switchTo")}</button>
        </div>
      </aside>
      <main className="main" id="main">
        <Suspense fallback={null}><Outlet /></Suspense>
      </main>
    </div>
  );
}

const router = createBrowserRouter(
  [
    {
      element: <Shell />,
      children: [
        { index: true, element: <Overview /> },
        { path: "requests", element: <Requests /> },
        { path: "requests/:id", element: <RequestView /> },
        { path: "products", element: <Products /> },
        { path: "products/new", element: <ProductEdit /> },
        { path: "products/:slug", element: <ProductEdit /> },
        { path: "publish", element: <Publish /> },
        { path: "users", element: <UsersPage /> },
        { path: "agents", element: <Agents /> },
        { path: "audit", element: <Audit /> },
        { path: "visitors", element: <Visitors /> },
        { path: "visitors/:ip", element: <VisitorView /> },
        { path: "account", element: <Account /> },
        { path: "*", element: <Missing /> },
      ],
    },
  ],
  { basename: "/admin" },
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SessionGate>
      <RouterProvider router={router} />
    </SessionGate>
  </StrictMode>,
);
