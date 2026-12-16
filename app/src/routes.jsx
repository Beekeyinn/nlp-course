import { createHashRouter, createMemoryRouter } from "react-router";
import { Home } from "./pages/Home.jsx";
import { NotFound } from "./pages/NotFound.jsx";
import { RouteError } from "./pages/RouteError.jsx";
import { SubjectRoute } from "./pages/SubjectRoute.jsx";
import { Layout } from "./shell/Layout.jsx";

export const routes = [
  {
    path: "/",
    element: <Layout />,
    // Pathless child: a throw in any page lands here, so Layout (top bar, sidebar) stays.
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Home /> },
          { path: ":pageId", element: <SubjectRoute /> },
          { path: ":pageId/:section", element: <SubjectRoute /> },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
];

// kind "memory" is for tests (opts.initialEntries). All router imports stay on "react-router".
export function createRouter(kind = "hash", opts) {
  return kind === "memory" ? createMemoryRouter(routes, opts) : createHashRouter(routes, opts);
}

export const router = createRouter();
