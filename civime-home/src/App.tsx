import { lazy, Suspense, useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { createBrowserRouter, RouterProvider } from "react-router";
import { Layout } from "./components/Layout";
import { applyCatalogData } from "./data/catalog";
import { API_BASE_URL, apiFetch } from "./config/api";

const Home = lazy(() => import("./pages/Home").then((module) => ({ default: module.Home })));
const Directory = lazy(() => import("./pages/Directory").then((module) => ({ default: module.Directory })));
const Detail = lazy(() => import("./pages/Detail").then((module) => ({ default: module.Detail })));
const About = lazy(() => import("./pages/About").then((module) => ({ default: module.About })));
const Contact = lazy(() => import("./pages/Contact").then((module) => ({ default: module.Contact })));
const Login = lazy(() => import("./pages/Accounts").then((module) => ({ default: module.Login })));
const Register = lazy(() => import("./pages/Accounts").then((module) => ({ default: module.Register })));
const NotFound = lazy(() => import("./pages/NotFound").then((module) => ({ default: module.NotFound })));
const CustomerDashboard = lazy(() => import("./pages/CustomerDashboard"));
const EngineerDashboard = lazy(() => import("./pages/EngineerDashboard"));
const AdminVerification = lazy(() => import("./pages/AdminVerification"));

const router = createBrowserRouter([
  // Public website (uses your normal Layout with header/footer)
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, element: <Home /> },
      { path: "projects", element: <Directory key="projects" /> },
      { path: "projects/:id", element: <Detail /> },
      { path: "engineers", element: <Directory key="engineers" people /> },
      { path: "engineers/:id", element: <Detail people /> },
      { path: "about", element: <About /> },
      { path: "contact", element: <Contact /> },
      { path: "login", element: <Login /> },
      { path: "login/reset", element: <Login reset /> },
      { path: "register", element: <Register /> },
      { path: "*", element: <NotFound /> },
    ],
  },

  // Signed-in customer workspace has its own navigation outside the public Layout.
  {
    path: "/customer/*",
    element: (
      <Suspense
        fallback={
          <div className="min-h-screen p-8 text-center text-forest" role="status">
            Loading your CIVIME workspace…
          </div>
        }
      >
        <CustomerDashboard />
      </Suspense>
    ),
  },
  {
    path: "/engineer/*",
    element: (
      <Suspense
        fallback={
          <div className="min-h-screen p-8 text-center text-forest" role="status">
            Loading your engineer workspace…
          </div>
        }
      >
        <EngineerDashboard />
      </Suspense>
    ),
  },
  {
    path: "/admin/*",
    element: (
      <Suspense fallback={<div className="min-h-screen p-8 text-center text-forest" role="status">Loading CIVIME admin…</div>}>
        <AdminVerification />
      </Suspense>
    ),
  },
]);

export default function App() {
  const [, setCatalogVersion] = useState(0);

  useEffect(() => {
    if (!API_BASE_URL) {
      console.error("VITE_API_URL is missing. Live marketplace listings cannot be loaded.");
      return;
    }
    let active = true;
    async function refreshCatalog() {
      try {
        const res = await apiFetch("/api/catalog");
        if (!res.ok) throw new Error("Backend not reachable");
        const data = await res.json();
        if (!active) return;
        applyCatalogData(data);
      } catch (err) {
        console.warn("Live marketplace listings could not be refreshed:", err);
      } finally {
        if (active) setCatalogVersion((version) => version + 1);
      }
    }
    void refreshCatalog();
    const timer = window.setInterval(() => { if (!document.hidden) void refreshCatalog(); }, 30_000);
    const onVisible = () => { if (!document.hidden) void refreshCatalog(); };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <Suspense
        fallback={
          <div className="min-h-screen p-8 text-center text-forest" role="status">
            Loading CIVIME…
          </div>
        }
      >
        <RouterProvider router={router} />
      </Suspense>
    </MotionConfig>
  );
}
