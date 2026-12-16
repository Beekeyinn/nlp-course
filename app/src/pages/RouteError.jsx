import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { reloadPage } from "../shell/loadFailure.js";

// Route-level errorElement: renders inside Layout's Outlet, so the top bar and sidebar stay.
export function RouteError() {
  const error = useRouteError();
  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`.trim()
    : error instanceof Error && error.message
      ? error.message
      : "";
  return (
    <div className="page">
      <h1>Something went wrong</h1>
      <div role="alert">
        <p>This page could not be shown. Reload it, or go back to the overview.</p>
        {detail ? (
          <p>
            <code>{detail}</code>
          </p>
        ) : null}
        <p>
          <button type="button" className="ctl" onClick={reloadPage}>
            Reload
          </button>{" "}
          <Link to="/">Go to the overview</Link>
        </p>
      </div>
    </div>
  );
}
