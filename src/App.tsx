import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Layout } from "./components/layout/Layout";
import Home from "./pages/Home";
import { routerBase } from "./lib/lang";

// After a new release, a tab opened on the old one asks for page files that no longer exist.
// Reload once so the visitor gets the new release, instead of a blank page.
function lazyPage<T extends React.ComponentType>(load: () => Promise<{ default: T }>) {
  return lazy(() =>
    load().catch((err) => {
      const key = "reloaded-for-release";
      const last = Number(sessionStorage.getItem(key) || 0);
      if (Date.now() - last > 10_000) {
        sessionStorage.setItem(key, String(Date.now()));
        location.reload();
        return new Promise<never>(() => {});
      }
      throw err;
    }),
  );
}

const Products = lazyPage(() => import("./pages/Products"));
const ProductDetail = lazyPage(() => import("./pages/ProductDetail"));
const Cart = lazyPage(() => import("./pages/Cart"));
const Wishlist = lazyPage(() => import("./pages/Wishlist"));
const Compare = lazyPage(() => import("./pages/Compare"));
const Quote = lazyPage(() => import("./pages/Quote"));
const Solutions = lazyPage(() => import("./pages/Solutions"));
const Industries = lazyPage(() => import("./pages/Industries"));
const About = lazyPage(() => import("./pages/About"));
const Contact = lazyPage(() => import("./pages/Contact"));
const Legal = lazyPage(() => import("./pages/Legal"));
const NotFound = lazyPage(() => import("./pages/NotFound"));

const page = (el: React.ReactNode) => <Suspense fallback={<div className="min-h-[100svh]" />}>{el}</Suspense>;

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/products", element: page(<Products />) },
      { path: "/products/:slug", element: page(<ProductDetail />) },
      { path: "/cart", element: page(<Cart />) },
      { path: "/wishlist", element: page(<Wishlist />) },
      { path: "/compare", element: page(<Compare />) },
      { path: "/quote", element: page(<Quote />) },
      { path: "/solutions", element: page(<Solutions />) },
      { path: "/industries", element: page(<Industries />) },
      { path: "/about", element: page(<About />) },
      { path: "/contact", element: page(<Contact />) },
      { path: "/legal", element: page(<Legal />) },
      { path: "*", element: page(<NotFound />) },
    ],
  },
], { basename: routerBase() });

export default function App() {
  return <RouterProvider router={router} />;
}
