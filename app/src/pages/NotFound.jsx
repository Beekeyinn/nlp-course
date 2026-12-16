import { Link } from "react-router";

export function NotFound() {
  return (
    <div className="page">
      <h1>Page not found</h1>
      <p>That address does not match any page.</p>
      <p>
        <Link to="/">Go to the overview</Link>
      </p>
    </div>
  );
}
