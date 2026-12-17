import { useRef } from "react";
import { scrollRegion } from "../scrollRegion.js";
import { useOverflow } from "../useOverflow.js";
import "./canvas.css";

// Hidden kind word per legend row, so a list read aloud says what each row is (shape alone is for sighted users).
const KIND = { bar: "vector", dot: "point" };

/** Plain twin in the stage. Wide table scrolls here, not the page (320px); focusable and named only while it overflows. */
export function Fallback({ label, children }) {
  const ref = useRef(null);
  const over = useOverflow(ref);
  return (
    <div className="gfx-fallback" ref={ref} {...scrollRegion(over, `${label}, plain version`)}>
      {children}
    </div>
  );
}

/**
 * DOM twin of Rotate3D and Konva2D (DESIGN 7.3). legend row = {id,label,value,swatch,shape,kind?}; kind "" = no word.
 * hosted: root is div role=group (no nested figure). statusKey: change to re-speak same text.
 */
export function Frame({ label, caption, rootRef, stage, children, controls, describe, describeId, legend, note, noteRef, status, statusKey, body, hosted = false }) {
  const bodyRef = useRef(null);
  const over = useOverflow(bodyRef);
  const Root = hosted ? "div" : "figure";
  const Cap = hosted ? "p" : "figcaption";
  return (
    <Root className="gfx" ref={rootRef} {...(hosted ? { role: "group" } : {})} aria-label={label}>
      <Cap className="gfx-cap">{caption}</Cap>
      {/* Note first: it says why the stage below is plain, so it reads before the plain twin. */}
      {note ? (
        <p className="gfx-note" role="note" tabIndex={-1} ref={noteRef}>
          {note}
        </p>
      ) : null}
      <div className="gfx-stage" {...stage}>
        {children}
      </div>
      {controls}
      <div className="gfx-body" ref={bodyRef} {...scrollRegion(over, label)}>
        {body}
        {describe ? (
          <p className="gfx-describe" id={describeId}>
            {describe}
          </p>
        ) : null}
        {legend?.length ? (
          <ul className="gfx-legend" role="list" aria-label={`${label}, values`}>
            {legend.map((it) => {
              const kind = it.kind ?? KIND[it.shape];
              return (
                <li key={it.id}>
                  <span className="gfx-swatch" data-shape={it.shape} style={{ "--swatch": `var(${it.swatch})` }} aria-hidden="true" />
                  {kind ? <span className="sr-only">{kind}, </span> : null}
                  <b>{it.label}</b>
                  {it.value ? <code>{it.value}</code> : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      <p className="sr-only" aria-live="polite">
        <span key={statusKey}>{status}</span>
      </p>
    </Root>
  );
}
