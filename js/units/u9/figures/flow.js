// Unit 9 flow kit: chip shorthand, data-flow box/edge/packet shorthand, and a data-flow figure driven by typed numbers.
import { h } from "../../../ui/dom.js";
import { numField } from "../../../ui/forms.js";
import { dataflowFigure } from "../../../ui/pane.js";
import { stepPart } from "../kit.js";

/** Chip: text, small sub-line, state class (is-on is-off is-new is-win is-miss). */
export const c = (t, sub, cls = "is-on") => ({ t, sub, cls });

// Box grid: 260 units between columns (box 140 wide, edge 120) and 200 between rows (box 64 high, edge 136). Edges under 120 crowd the chips.
export const B = (id, label, col, row, math) => ({ id, label, x: col * 260, y: row * 200, w: 140, h: 64, colorVar: null, math });
export const E = (from, to, shape) => ({ from, to, shape });
/** Box panel: formula, "In words" line, live values (label -> string). */
export const M = (tex, inWords, values) => ({ tex, inWords, values });
export const pk = (edge, label, shape) => ({ edge, label, colorVar: null, shape });
export const shape = (...d) => `[${d.join(", ")}]`;

// numFlow: number inputs over a data flow. init {key: n}; fields = numField opts; def(state) -> {boxes, edges, steps}, plain-value math/shape, fixed geometry.
// normalise(state) keeps dependents legal (k <= n), inputs re-synced after; a field moved by it is announced (polite note, field.why gives the rule). Edit re-derives panels, edge labels, packets, captions; numInput holds invalid text back.
export const numFlow = ({ init, fields, def, normalise = (s) => s }) => (host, api) => {
  let state = { ...init };
  let fig = null;
  const note = h("p", { class: "fld-hint", role: "status", "aria-live": "polite" });
  const ctls = fields.map(({ key, label, why, ...opts }) =>
    numField(
      label,
      state[key],
      (v) => {
        const want = { ...state, [key]: v };
        state = normalise(want);
        // clamped silently before: say which field moved and why
        const moved = fields.filter((f) => state[f.key] !== want[f.key]);
        note.textContent = moved.map((f) => `${f.label} set to ${state[f.key]}${f.why ? `: ${f.why}` : ""}.`).join(" ");
        ctls.forEach((x, i) => x.sync(state[fields[i].key]));
        fig.controller.update(state);
      },
      opts,
    ),
  );
  const ed = h("div", { class: "ctl-row" }, ...ctls.map((x) => x.el));
  const root = h("div");
  host.append(ed, note, root);
  const d0 = def(state);
  fig = dataflowFigure({
    boxes: d0.boxes.map((b, i) => ({ ...b, math: (s) => def(s).boxes[i].math })),
    edges: d0.edges.map((e, i) => ({ ...e, shape: (s) => def(s).edges[i].shape })),
    steps: (s) => def(s).steps,
    state,
  })(root, api);
  return {
    ...fig,
    destroy() {
      fig.destroy();
      ed.remove();
      note.remove();
      root.remove();
    },
  };
};

/** Data-flow part: one beat per step, label and body taken from the steps of def(init). */
export const flowPart = (spec) => {
  const steps = spec.def(spec.init).steps;
  return stepPart("dataflow", numFlow(spec), steps, (s) => s.label);
};
