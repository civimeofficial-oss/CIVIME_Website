import { lazy, Suspense, useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { createBrowserRouter, RouterProvider } from "react-router";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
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
]);

export default function App() {
  const [, setCatalogVersion] = useState(0);

  useEffect(() => {
    if (!API_BASE_URL) {
      console.error("VITE_API_URL is missing. The website is showing its bundled catalog until the API is configured.");
      return;
    }
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);

    apiFetch("/api/catalog", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Backend not reachable");
        return res.json();
      })
      .then((data) => {
        applyCatalogData(data);
      })
      .catch((err) => {
        console.warn("Using fallback catalog data:", err);
      })
      .finally(() => {
        window.clearTimeout(timeout);
        setCatalogVersion((version) => version + 1);
      });

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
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
      <Analytics />
      <SpeedInsights />
    </MotionConfig>
  );
}
