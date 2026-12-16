import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Layout } from "./components/layout/Layout";
import Home from "./pages/Home";

const Products = lazy(() => import("./pages/Products"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const Cart = lazy(() => import("./pages/Cart"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Compare = lazy(() => import("./pages/Compare"));
const Quote = lazy(() => import("./pages/Quote"));
const Solutions = lazy(() => import("./pages/Solutions"));
const Industries = lazy(() => import("./pages/Industries"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Legal = lazy(() => import("./pages/Legal"));
const NotFound = lazy(() => import("./pages/NotFound"));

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
], { basename: import.meta.env.BASE_URL });

export default function App() {
  return <RouterProvider router={router} />;
}
