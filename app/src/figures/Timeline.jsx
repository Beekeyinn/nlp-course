import { useRef } from "react";
import { MathText } from "../math/MathText.jsx";
import { useOverflow } from "./useOverflow.js";
import "./figures.css";

const ORIENTATIONS = ["horizontal", "vertical"];
// HTML "valid year string": 4+ digits, no leading zero. Else <time datetime> would lie.
const PLAIN_YEAR = /^[1-9]\d{3,}$/;

// Bad authoring throws; FigureBoundary/SectionBoundary shows it.
function validate(events, current, orientation, caption) {
  const at = `Timeline "${caption}"`;
  if (!Array.isArray(events) || events.length === 0) throw new Error(`${at}: events must be a non-empty array`);
  if (orientation !== undefined && !ORIENTATIONS.includes(orientation)) {
    throw new Error(`${at}: orientation must be "horizontal" or "vertical", got "${orientation}"`);
  }
  const ids = new Set();
  events.forEach((e, i) => {
    if (!e || typeof e.id !== "string" || e.id === "") throw new Error(`${at}: event ${i} needs a non-empty string id`);
    if (ids.has(e.id)) throw new Error(`${at}: duplicate event id "${e.id}"`);
    ids.add(e.id);
    if (String(e.year ?? "").trim() === "") throw new Error(`${at}: event "${e.id}" needs a non-empty year`);
    if (typeof e.label !== "string" || e.label.trim() === "") throw new Error(`${at}: event "${e.id}" needs a non-empty label`);
  });
  if (current != null && !ids.has(current)) throw new Error(`${at}: current "${current}" matches no event id`);
}

// events chronological {id,year,label,text?,href?}; current id = aria-current + "Now viewing" word + thick marker.
// orientation omitted = CSS picks (vertical <40rem), given = forced; same DOM. Rail/markers decorative CSS.
export function Timeline({ events, caption, current, orientation }) {
  const scroller = useRef(null);
  const over = useOverflow(scroller, `${events?.length}:${orientation}`);

  validate(events, current, orientation, caption);

  return (
    <div
      ref={scroller}
      className="timeline-scroll"
      {...(over ? { tabIndex: 0, role: "group", "aria-label": `${caption} (scrolls sideways)` } : {})}
    >
      {/* role=list: list-style:none makes Safari drop list semantics; order matters here. */}
      <ol className="timeline" role="list" aria-label={caption} data-orientation={orientation}>
        {events.map((e) => {
          const year = String(e.year);
          const YearTag = PLAIN_YEAR.test(year) ? "time" : "span";
          const isCurrent = e.id === current;
          return (
            <li key={e.id} aria-current={isCurrent ? "true" : undefined}>
              <YearTag className="tl-year" {...(YearTag === "time" ? { dateTime: year } : {})}>
                {year}
              </YearTag>
              <div className="tl-body">
                {/* Link name = visible label (WCAG 2.5.3). */}
                <strong className="tl-label">{e.href ? <a href={e.href}>{e.label}</a> : e.label}</strong>
                {isCurrent ? <span className="tl-now">Now viewing</span> : null}
                {e.text ? (
                  <p className="tl-text">
                    <MathText text={e.text} />
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
