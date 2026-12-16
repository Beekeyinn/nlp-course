import { useLayoutEffect, useRef } from "react";
import { carry } from "../unitFocus.js";
import { focusTitle } from "./ids.js";

/** One h1 while the focus chunk loads (the text the page will show), plus a status. Hands focus on like UnitLoading. */
export function FocusLoading({ id }) {
  const h1 = useRef(null);
  useLayoutEffect(() => {
    carry.v = false;
    return () => {
      carry.v = document.activeElement === h1.current;
    };
  }, []);
  return (
    <div className="page">
      <h1 ref={h1} tabIndex={-1}>
        {focusTitle(id)}
      </h1>
      <p role="status">Loading…</p>
    </div>
  );
}
