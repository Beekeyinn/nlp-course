import { lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from "react";
import { SwapBoundary } from "./Swap.jsx";
import { Fallback, Frame } from "./Frame.jsx";
import { useNear } from "./useNear.js";
import { useNoteFocus } from "./useNoteFocus.js";
import { dataError, useForcedColors, useTokenColours } from "./tokens.js";
import { useWidth } from "../useWidth.js";

// konva and react-konva load only when a Konva2D renders (lazy inner module).
const KonvaStage = lazy(() => import("./KonvaStage.jsx"));

let probed;
const canvasOk = () => {
  if (probed === undefined) {
    try {
      probed = Boolean(document.createElement("canvas").getContext("2d"));
    } catch {
      probed = false;
    }
  }
  return probed;
};

const NOTES = {
  broken: "The drawing is not available here. A plain version of the same values is shown.",
  forced: "High-contrast colours are on, so the drawing is off. A plain version of the same values is shown.",
};
const MIN_TEXT = 12; // CSS px floor, WCAG legible text

const bad = (msg) => {
  throw dataError(`Konva2D: ${msg}`);
};
const isName = (s) => typeof s === "string" && s.trim() !== "";
const num = (n, what) => {
  if (!Number.isFinite(n)) bad(`${what} must be a finite number`);
};
const opt = (n, what) => {
  if (n !== undefined) num(n, what);
};
const pos = (n, what) => {
  if (!(Number.isFinite(n) && n > 0)) bad(`${what} must be a positive finite number`);
};

// Data errors throw in the parent, outside SwapBoundary, so FigureBoundary shows them.
function validate({ label, viewBox, shapes, legend, fallback, step, steps }) {
  if (!isName(label)) bad("label must be a non-empty string");
  if (fallback == null || fallback === false) bad("fallback is required: the plain version of the same values");
  if (!Array.isArray(viewBox) || viewBox.length !== 2) bad("viewBox must be [width, height]");
  pos(viewBox[0], "viewBox width");
  pos(viewBox[1], "viewBox height");
  if (!Number.isInteger(steps) || steps < 1) bad("steps must be a whole number of at least 1");
  if (!Number.isInteger(step) || step < 0 || step > steps - 1) bad(`step must be a whole number from 0 to ${steps - 1}`);
  if (!Array.isArray(shapes)) bad("shapes must be an array");
  if (legend != null && !Array.isArray(legend)) bad("legend must be an array");
  legend?.forEach((it, i) => {
    if (!isName(it?.label)) bad(`legend ${i} needs a label`);
    if (!isName(it.swatch) || !it.swatch.startsWith("--")) bad(`legend ${i} needs a swatch colour token such as --c-w`);
  });
  shapes.forEach((s, i) => {
    const at = `shape ${i}`;
    if (!isName(s?.colour) || !s.colour.startsWith("--")) bad(`${at} needs a colour token such as --c-w`);
    opt(s.width, `${at} width`);
    switch (s.type) {
      case "line":
        if (!Array.isArray(s.points) || s.points.length < 4 || s.points.length % 2) bad(`${at} points must be pairs, at least two points`);
        s.points.forEach((p) => num(p, `${at} point`));
        break;
      case "circle":
        num(s.x, `${at} x`);
        num(s.y, `${at} y`);
        pos(s.r, `${at} r`);
        break;
      case "rect":
        ["x", "y", "w", "h"].forEach((k) => num(s[k], `${at} ${k}`));
        break;
      case "text":
        num(s.x, `${at} x`);
        num(s.y, `${at} y`);
        if (typeof s.text !== "string") bad(`${at} text must be a string`);
        if (s.size !== undefined && !(Number.isFinite(s.size) && s.size >= MIN_TEXT)) bad(`${at} size must be a number of at least ${MIN_TEXT}`);
        break;
      default:
        bad(`${at} has unknown type ${String(s?.type)}`);
    }
  });
}

/**
 * 2D canvas plus DOM twin (DESIGN 7.3). Props validated: bad data throws a data error. fallback required. Without onStep the host steps.
 * announceSteps: speak "Step i of n" only after a step asked for here, never a host change (Play).
 * Gate (no prop, every host): the KonvaStage chunk loads only once near viewport (useNear); till then the plain twin fills the same box.
 */
export default function Konva2D({ label, caption, describe, viewBox, shapes, legend, fallback, step = 0, steps = 1, onStep, announceSteps = true, hosted = false }) {
  validate({ label, viewBox, shapes, legend, fallback, step, steps });
  const [vw, vh] = viewBox;
  const id = useId();
  const box = useRef(null);
  const width = useWidth(box); // null until measured; zero reads (hidden tab) are ignored
  const [broke, setBroke] = useState(() => !canvasOk());
  const forced = useForcedColors();
  const plain = broke ? "broken" : forced ? "forced" : null;
  const root = useRef(null);
  const near = useNear(root);
  const noteRef = useRef(null);
  const colours = useTokenColours([...new Set(["--font-mono", ...shapes.map((s) => s.colour)])]);
  const onError = useCallback(() => setBroke(true), []);

  const [status, setStatus] = useState({ text: "", n: 0 });
  const say = (text) => setStatus((s) => ({ text, n: s.n + 1 }));
  useNoteFocus(root, noteRef, plain, say, NOTES);
  const asked = useRef(null); // step the student asked for here; a host-driven change (Play) never matches
  useEffect(() => {
    // Always read and clear: a stale ask (host jumped past it) must not speak when the host later lands there.
    const mine = asked.current === step;
    asked.current = null;
    if (!mine || !announceSteps) return;
    setStatus((s) => ({ text: `Step ${step + 1} of ${steps}. ${describe ?? ""}`.trim(), n: s.n + 1 }));
  }, [step, steps, describe, announceSteps]);

  // atEnd: the ask pointed forward (Next, End); at steps=1 both ends are one step, so the word follows the ask.
  const go = (next, atEnd) => {
    const to = Math.min(Math.max(next, 0), steps - 1);
    if (to === step) {
      say(atEnd ? "Last step." : "First step.");
      return;
    }
    asked.current = to;
    onStep(to);
  };

  const keysId = `${id}-keys`;
  const stage =
    onStep && !plain && near
      ? {
          role: "group",
          tabIndex: 0,
          "aria-label": `${label}, plot`,
          "aria-describedby": describe ? `${keysId} ${id}-describe` : keysId,
          onKeyDown(e) {
            if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
            const ask = { ArrowLeft: [step - 1, false], ArrowRight: [step + 1, true], Home: [0, false], End: [steps - 1, true] }[e.key];
            if (!ask) return;
            e.preventDefault();
            go(...ask);
          },
        }
      : undefined;

  return (
    <Frame
      rootRef={root}
      noteRef={noteRef}
      label={label}
      caption={caption}
      stage={stage}
      describe={describe}
      describeId={`${id}-describe`}
      legend={legend?.map((it) => ({ kind: "", ...it }))}
      status={status.text}
      statusKey={status.n}
      hosted={hosted}
      note={plain ? NOTES[plain] : undefined}
      body={
        !plain && near && onStep ? (
          <p className="sr-only" id={keysId}>
            Left and Right arrows change the step. Home and End go to the first and last step.
          </p>
        ) : null
      }
      controls={
        onStep ? (
          <div className="gfx-ctl" role="group" aria-label="Steps">
            {/* aria-disabled, not disabled: focus is never lost at an end (DESIGN 6.6). */}
            <button type="button" className="ctl" aria-disabled={step <= 0} onClick={() => go(step - 1, false)}>
              Previous step
            </button>
            <span className="gfx-count">
              Step {step + 1} of {steps}
            </span>
            <button type="button" className="ctl" aria-disabled={step >= steps - 1} onClick={() => go(step + 1, true)}>
              Next step
            </button>
          </div>
        ) : null
      }
    >
      {plain ? (
        <Fallback label={label}>{fallback}</Fallback>
      ) : (
        // Box keeps the figure's aspect, so waiting, loading and drawn states have the same height (no layout shift).
        <div ref={box} className="gfx-box" style={{ aspectRatio: `${vw} / ${vh}`, "--ar": vw / vh }}>
          {!near ? (
            <Fallback label={label}>{fallback}</Fallback>
          ) : width ? (
            <SwapBoundary onError={onError}>
              <Suspense fallback={<p role="status" className="gfx-loading">Loading figure…</p>}>
                {/* The canvas is a picture only: the DOM twin carries the meaning. */}
                <div aria-hidden="true">
                  <KonvaStage shapes={shapes} colours={colours} width={width} viewW={vw} viewH={vh} />
                </div>
              </Suspense>
            </SwapBoundary>
          ) : null}
        </div>
      )}
    </Frame>
  );
}
