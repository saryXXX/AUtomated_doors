import { StrictMode, Suspense, lazy, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, NavLink, Outlet, RouterProvider, useLocation } from "react-router-dom";
import { Activity, Boxes, Cpu, Inbox, LogOut, Menu, Rocket, ScrollText, UserRound, Users, X } from "lucide-react";
import { can, type Role } from "./api";
import { useData } from "./useData";
import { Logo, SessionGate, useSession } from "./session";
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
const Account = lazy(() => import("./pages/Account"));

const NAV: { to: string; label: string; icon: typeof Activity; role: Role }[] = [
  { to: "/", label: "Visits", icon: Activity, role: "viewer" },
  { to: "/requests", label: "Requests", icon: Inbox, role: "editor" },
  { to: "/products", label: "Products", icon: Boxes, role: "viewer" },
  { to: "/publish", label: "Publish", icon: Rocket, role: "viewer" },
  { to: "/users", label: "People", icon: Users, role: "admin" },
  { to: "/agents", label: "Render agents", icon: Cpu, role: "admin" },
  { to: "/audit", label: "Activity log", icon: ScrollText, role: "admin" },
];

function Shell() {
  const { me, signOut } = useSession();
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
          {open ? <X aria-hidden /> : <Menu aria-hidden />}<span className="sr-only">Menu</span>
        </button>
      </header>
      <aside id="side" className={`side ${open ? "is-open" : ""}`}>
        <span className="brand"><Logo /> GAAP dashboard</span>
        <nav aria-label="Dashboard">
          {NAV.filter((n) => can(me, n.role)).map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"}>
              <Icon aria-hidden /> {label}
              {to === "/requests" && !!waiting?.new && <span className="nav-count tnum" aria-label={`${waiting.new} new`}>{waiting.new}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <NavLink to="/account" className="row" style={{ textDecoration: "none" }}><UserRound size={16} aria-hidden /> {me.name}</NavLink>
          <span className="soft">{me.role === "admin" ? "Admin" : me.role === "editor" ? "Editor" : "Viewer"}</span>
          <a href="/" className="soft">Open the site</a>
          <button className="btn btn-ghost btn-small" onClick={signOut}><LogOut aria-hidden /> Sign out</button>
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
        { path: "account", element: <Account /> },
        { path: "*", element: <p>This page does not exist in the dashboard.</p> },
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
