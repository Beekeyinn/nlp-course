import { useMemo } from "react";
import { fill } from "../../../js/shared/fill.js";
import { MathText } from "../math/MathText.jsx";
import { BOX_W, Flow, boxSize } from "./Flow.jsx";
import { crossesGap, labelGap, labelText } from "./flowGeometry.js";

const GAP = 130; // floor: fits the usual packet label centred on the arrow
const ROW_GAP = 32; // air between lanes

const fillAll = (arr, values) => arr.map((t) => fill(t, values));
const call = (v, values) => (typeof v === "function" ? v(values) : v);

// stages -> Flow props, pure. stage {id,label,op,out,col,row,at,title,lines,body}: op/out = sub before/after reached.
// body {lines,grid,hi,digits,gridLabel} or fn(values); lines = dialog maths; packets = chain labels;
// edges (+at = lit step, default target stage; loop: source stage), active[step] = ids lit per step (several steps may share a box), groups override.
export function stageFlowProps({ stages, packets = [], edges, step = 0, values = {}, active, groups, bodyOnReach = true, gap = GAP, rowGap = ROW_GAP }) {
  // Step is kept as given (>= 0): a figure may have more steps than boxes. Default lighting uses the last box then.
  const now = Math.max(step, 0);
  const at = Math.min(now, Math.max(stages.length - 1, 0));
  const draft = stages.map((s, i) => {
    const b = call(s.body, values);
    return {
      id: s.id,
      label: s.label,
      op: s.op === undefined ? undefined : fill(s.op, values),
      out: s.out === undefined ? undefined : fill(s.out, values),
      sub: s.sub === undefined ? undefined : fill(s.sub, values),
      reachedAt: s.at ?? i,
      bodyOnReach,
      lines: b?.lines ? fillAll(b.lines, values) : undefined,
      grid: b?.grid,
      hi: b?.hi,
      digits: b?.digits,
      gridLabel: b?.gridLabel,
      width: s.width,
      height: s.height,
    };
  });
  const rawEdges = edges ?? packets.map((p, i) => ({ source: stages[i].id, target: stages[i + 1].id, packet: p }));
  const index = new Map(stages.map((s, i) => [s.id, i]));
  // An edge lights with the stage it feeds; a loop edge (data goes back) lights with the stage it leaves.
  const litAt = (e) => e.at ?? index.get(e.route === "loop" ? e.source : e.target);
  const flowEdges = rawEdges.map((e, i) => {
    const { at: _at, ...rest } = e;
    return { ...rest, id: e.id ?? `e${i}`, packet: e.packet === undefined ? undefined : fill(e.packet, values), slot: e.slot === undefined ? undefined : [].concat(e.slot).map((t) => fill(t, values)) };
  });
  // A label on an edge that runs right to left sits centred in the gap between two columns: the gap grows to hold the widest (slot: over all steps), never narrower than `gap`. A vertical drop labels beside itself.
  const gapNow = Math.max(gap, ...flowEdges.filter((e) => labelText(e) && crossesGap(e)).map((e) => labelGap(labelText(e))));
  const sizes = draft.map(boxSize);
  const cols = new Map();
  const rows = new Map();
  stages.forEach((s, i) => {
    const c = s.col ?? i;
    const r = s.row ?? 0;
    cols.set(c, Math.max(cols.get(c) ?? BOX_W, sizes[i].w));
    rows.set(r, Math.max(rows.get(r) ?? 0, sizes[i].h));
  });
  const offsets = (m, space) => {
    const out = new Map();
    let at0 = 0;
    for (const k of [...m.keys()].sort((a, b) => a - b)) {
      out.set(k, at0);
      at0 += m.get(k) + space;
    }
    return out;
  };
  const colX = offsets(cols, gapNow);
  const rowY = offsets(rows, rowGap);
  const nodes = draft.map((n, i) => {
    const s = stages[i];
    const lines = s.lines ? (typeof s.lines === "function" ? s.lines(values) : fillAll(s.lines, values)) : null;
    return {
      ...n,
      position: { x: s.x ?? colX.get(s.col ?? i), y: s.y ?? rowY.get(s.row ?? 0) },
      math: lines
        ? {
            title: s.title ?? s.label,
            content: (
              <div>
                {lines.map((t) => (
                  <p key={t}>
                    <MathText text={t} />
                  </p>
                ))}
              </div>
            ),
          }
        : undefined,
    };
  });
  const activeIds =
    active?.[now] ?? [...rawEdges.flatMap((e, i) => (litAt(e) === at ? [flowEdges[i].id] : [])), stages[at]?.id].filter(Boolean);
  return { nodes, edges: flowEdges, groups, activeIds, step: now };
}

/** Flow built from stages. Extra props (label, animate, onOpen) go straight to Flow. */
export function StageFlow({ stages, packets, edges, step, values, active, groups, bodyOnReach, gap, rowGap, ...rest }) {
  const props = useMemo(
    () => stageFlowProps({ stages, packets, edges, step, values, active, groups, bodyOnReach, gap, rowGap }),
    [stages, packets, edges, step, values, active, groups, bodyOnReach, gap, rowGap],
  );
  return <Flow {...props} {...rest} />;
}
