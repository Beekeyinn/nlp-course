import { useCallback, useId, useRef, useState } from "react";
import { Fallback, Frame } from "../canvas/Frame.jsx";
import { useNear } from "../canvas/useNear.js";
import { useNoteFocus } from "../canvas/useNoteFocus.js";
import { dataError, useForcedColors, useTokenColours } from "../canvas/tokens.js";
import { showNum } from "../figureHelpers.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import Scene, { STEP, clampView, webglOk } from "./Scene.jsx";

const DEFAULT_VIEW = { yaw: 30, pitch: 20 };
const CAMERAS = ["persp", "perspective", "ortho"];
const KEYS = {
  ArrowLeft: { yaw: -STEP },
  ArrowRight: { yaw: STEP },
  ArrowUp: { pitch: -STEP },
  ArrowDown: { pitch: STEP },
};
const BUTTONS = [
  ["Turn left", "ArrowLeft"],
  ["Turn right", "ArrowRight"],
  ["Tilt up", "ArrowUp"],
  ["Tilt down", "ArrowDown"],
];
const NOTES = {
  unsupported: "The 3D view is not available here. A flat picture of the same values is shown.",
  lost: "The 3D view stopped working. A flat picture of the same values is shown.",
  forced: "High-contrast colours are on, so the 3D view is off. A flat picture of the same values is shown.",
};

const bad = (msg) => {
  throw dataError(`Rotate3D: ${msg}`);
};
const isName = (s) => typeof s === "string" && s.trim() !== "";
const v3 = (a, who) => {
  if (!Array.isArray(a) || a.length !== 3 || !a.every(Number.isFinite)) bad(`${who} needs three finite numbers`);
};

// Data errors throw here, outside SwapBoundary, so FigureBoundary shows them.
function validate({ label, describe, fallback, axes, extent, vectors, points, camera, defaultView }) {
  if (!isName(label)) bad("label must be a non-empty string");
  if (!isName(describe)) bad("describe is required: the values in words");
  if (fallback == null || fallback === false) bad("fallback is required: the flat picture of the same values");
  if (!(Number.isFinite(extent) && extent > 0)) bad("extent must be a positive finite number");
  if (!CAMERAS.includes(camera)) bad(`camera must be one of ${CAMERAS.join(", ")}`);
  if (!Number.isFinite(defaultView?.yaw) || !Number.isFinite(defaultView?.pitch)) bad("defaultView needs finite yaw and pitch numbers");
  if (axes != null && !["x", "y", "z"].every((k) => isName(axes[k]))) bad("axes needs short names for x, y and z");
  const item = (kind, it, key) => {
    const who = `${kind} ${it.id ?? it.label}`;
    v3(it[key], who);
    if (!isName(it.label)) bad(`${who} needs a label`);
    if (typeof it.colour !== "string" || !it.colour.startsWith("--")) bad(`${who} needs a colour token such as --c-q`);
    if (it.value !== undefined && !isName(it.value)) bad(`${who} value must be a non-empty string`);
  };
  vectors.forEach((v) => item("vector", v, "to"));
  points.forEach((p) => item("point", p, "at"));
}

const yawWords = (yaw) => (yaw === 0 ? "facing front" : `${Math.abs(yaw)} degrees ${yaw > 0 ? "right" : "left"} of front`);
const pitchWords = (pitch) => (pitch === 0 ? "level" : `${Math.abs(pitch)} degrees ${pitch > 0 ? "down" : "up"} from level`);

/** The view in words: where it sits, not which way it moved. */
export const viewWords = ({ yaw, pitch }) => `${yawWords(yaw)}, ${pitchWords(pitch)}`;

const turned = (a, b) => {
  const d = Math.abs(a - b);
  return Math.min(d, 360 - d);
};

/**
 * Drag-or-keyboard 3D figure plus DOM twin (DESIGN 7.3). Props validated: bad data throws a data error. describe and fallback required.
 * Live region speaks the change and new place once, not describe (aria-describedby). Lost WebGL or forced colours swap for good.
 * vectors/points: optional value = legend string (default "(x, y, z)").
 * Gate (no prop, every host): until near viewport (useNear) only the fallback table shows, in the 4:3 box: no probe, chunk or canvas.
 */
export default function Rotate3D({ label, caption, describe, axes, extent = 1, vectors = [], points = [], camera = "persp", fallback, defaultView = DEFAULT_VIEW, hosted = false }) {
  validate({ label, describe, fallback, axes, extent, vectors, points, camera, defaultView });
  const id = useId();
  const hintId = `${id}-hint`;
  const viewId = `${id}-view`;
  const describeId = `${id}-describe`;
  const [view, setView] = useState(() => clampView(defaultView));
  const [status, setStatus] = useState({ text: "", n: 0 });
  const [later, setLater] = useState(null); // lost or broke after mount
  const forced = useForcedColors();
  const live = useRef(view);
  const say = useCallback((text) => setStatus((s) => ({ text, n: s.n + 1 })), []);
  const pa = usePointerAnnounce(() => say(`Now ${viewWords(live.current)}.`));
  const near = useNear(pa.ref);
  // Not near: constructor check only (no probe context). Near: real probe. Both pre-paint: no flash of controls.
  const noGl = near ? !webglOk() : typeof WebGL2RenderingContext === "undefined";
  const plain = noGl ? "unsupported" : later || (forced ? "forced" : null);
  const idle = !near && !plain; // waiting, not a failure: table only

  const move = (next, said) => {
    const v = clampView(next);
    const old = live.current;
    if (v.yaw === old.yaw && v.pitch === old.pitch) return false;
    live.current = v;
    setView(v);
    if (!pa.hold()) say(said(old, v)); // pointer down in figure: speak on release
    return true;
  };
  const nudge = (key) => {
    const old = live.current;
    const to = { yaw: old.yaw + (KEYS[key].yaw ?? 0), pitch: old.pitch + (KEYS[key].pitch ?? 0) };
    const turn = KEYS[key].yaw !== undefined;
    const said = turn
      ? (a, b) => `Turned ${turned(a.yaw, b.yaw)} degrees; now ${yawWords(b.yaw)}.`
      : (a, b) => `Tilted ${Math.abs(a.pitch - b.pitch)} degrees; now ${pitchWords(b.pitch)}.`;
    if (!move(to, said)) say(`Already tilted as far ${key === "ArrowUp" ? "up" : "down"} as it goes.`); // yaw wraps, only pitch can stop
  };
  const reset = () => {
    if (!move(defaultView, (_, b) => `View reset; now ${viewWords(b)}.`)) say("View is already at the default.");
  };
  const drag = (next) => move(next, (_, b) => `Now ${viewWords(b)}.`);

  // Lost context or forced colours: useNoteFocus lands focus on the note if it sat in the figure, else speaks the note.
  const noteRef = useRef(null);
  useNoteFocus(pa.ref, noteRef, plain, say, NOTES);

  const colours = useTokenColours([...new Set(["--ink-muted", "--font-sans", ...vectors.map((v) => v.colour), ...points.map((p) => p.colour)])]);
  const scene = { extent, axes, vectors: vectors.map(({ to, colour, label: l }) => ({ to, colour, label: l })), points: points.map(({ at, colour, label: l }) => ({ at, colour, label: l })) };

  const legend = [
    ...vectors.map((v, i) => ({ id: `v${i}`, label: v.label, value: v.value ?? `(${v.to.map(showNum).join(", ")})`, swatch: v.colour, shape: "bar", kind: "vector" })),
    ...points.map((p, i) => ({ id: `p${i}`, label: p.label, value: p.value ?? `(${p.at.map(showNum).join(", ")})`, swatch: p.colour, shape: "dot", kind: "point" })),
  ];
  if (axes) legend.push({ id: "axes", label: "Axes", value: ["x", "y", "z"].map((k) => `${k} axis ${axes[k]}`).join(", "), swatch: "--ink-muted", shape: "bar", kind: "" });

  const stage = plain || idle
    ? undefined
    : {
        role: "group",
        tabIndex: 0,
        "aria-label": `${label}, 3D view`,
        "aria-describedby": `${hintId} ${viewId} ${describeId}`,
        onKeyDown(e) {
          if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
          if (e.key === "Home") {
            e.preventDefault();
            reset();
          } else if (KEYS[e.key]) {
            e.preventDefault(); // also keeps SeeIt's arrow stepping out of a rotate
            nudge(e.key);
          }
        },
      };

  // Caption keeps the author's line; the hint (only while the view is live) names every control, so touch users know the Tilt buttons exist.
  const captionNode = (
    <>
      {caption}
      {plain || idle ? null : (
        <span className="gfx-hint" id={hintId}>
          Drag to turn it (sideways on touch). Arrow keys turn and tilt it by {STEP} degrees, Home resets. The Tilt up and Tilt down buttons tilt it.
        </span>
      )}
    </>
  );

  return (
    <Frame
      label={label}
      caption={captionNode}
      rootRef={pa.ref}
      stage={stage}
      describe={describe}
      describeId={describeId}
      legend={legend}
      status={status.text}
      statusKey={status.n}
      hosted={hosted}
      noteRef={noteRef}
      note={plain ? NOTES[plain] : undefined}
      body={
        plain || idle ? null : (
          <p className="gfx-state" id={viewId}>
            View: {viewWords(view)}.
          </p>
        )
      }
      controls={
        plain || idle ? null : (
          <div className="gfx-ctl" role="group" aria-label="Change the view">
            {BUTTONS.map(([name, key]) => (
              <button key={key} type="button" className="ctl" onClick={() => nudge(key)}>
                {name}
              </button>
            ))}
            <button type="button" className="ctl" onClick={reset}>
              Reset view
            </button>
          </div>
        )
      }
    >
      {near ? (
        <Scene label={label} scene={scene} colours={colours} view={view} onView={drag} camera={camera} fallback={fallback} onFail={setLater} />
      ) : idle ? (
        <div className="gfx-pending">
          <Fallback label={label}>{fallback}</Fallback>
        </div>
      ) : (
        <Fallback label={label}>{fallback}</Fallback>
      )}
    </Frame>
  );
}
