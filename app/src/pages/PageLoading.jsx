import { useLayoutEffect, useRef } from "react";
import { carry } from "./unitFocus.js";

/** The h1 and a status while a lazy page chunk loads. Hands focus on like UnitLoading: children = the heading content, className = the page's own. */
export function PageLoading({ className = "page", head, status = "Loading…" }) {
  const h1 = useRef(null);
  useLayoutEffect(() => {
    carry.v = false;
    return () => {
      carry.v = document.activeElement === h1.current;
    };
  }, []);
  return (
    <div className={className}>
      {head(h1)}
      <p role="status">{status}</p>
    </div>
  );
}
