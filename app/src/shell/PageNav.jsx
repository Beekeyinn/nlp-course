import { Link, useLocation, useParams } from "react-router";
import { pageNav } from "./pageNav.js";
import { useImportantOnly } from "./useImportantMode.js";
import "./page-nav.css";

// Previous/Next at foot of <main>, mounted once by Layout. Plain router links: Layout's route-change rule
// (h1 focus, title, status) already runs on every page change, so no focus code here.
function Step({ to, title, dir, rel }) {
  return (
    // aria-label: exact "Dir: title" name. Old sr-only ": " span gave "Dir : title". Visible text starts with dir (WCAG 2.5.3).
    <Link to={to} rel={rel} className={`page-nav-link page-nav-${rel}`} aria-label={`${dir}: ${title}`}>
      <span className="page-nav-dir">{dir}</span>
      <span className="page-nav-title">{title}</span>
    </Link>
  );
}

export function PageNav() {
  const { pathname } = useLocation();
  const { pageId } = useParams();
  const { on: importantOnly } = useImportantOnly();
  // "/" = Home. Catch-all route has no pageId: pageNav(undefined) gives no links, so a 404 stays bare.
  const { prev, next } = pageNav(pathname === "/" ? "" : pageId, { importantOnly });
  if (!prev && !next) return null;
  return (
    <nav className="page-nav" aria-label="Previous and next page">
      {prev && <Step to={prev.to} title={prev.title} dir="Previous" rel="prev" />}
      {next && <Step to={next.to} title={next.title} dir="Next" rel="next" />}
    </nav>
  );
}
