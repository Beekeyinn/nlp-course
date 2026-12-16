import { pageById } from "../../../js/curriculum.js";

// Relative href: resolves against the app base, so it works under any deploy prefix.
export function NotMigrated({ id }) {
  const title = pageById[id]?.title ?? id;
  return (
    <div className="page">
      <h1>{title}</h1>
      <p>This subject has not been moved to the new site yet.</p>
      <p>
        <a href={`legacy/index.html#/${encodeURIComponent(id)}`}>Open this subject in the current site</a>
      </p>
    </div>
  );
}
