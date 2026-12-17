import { StageFlow } from "../StageFlow.jsx";
import ValueBars from "../u7/value-bars.jsx";
import { Experts, PatchGrid } from "./u9-3-1-intuition.jsx";
import Rows from "./rows.jsx";
import "./u9-3-1-intuition.css";

const LAST = 6;

// op = what the box does (until its step is reached); out = its live result; lines = the values in its dialog.
const STAGES = [
  { id: "img", label: "Image", op: "read the image", out: "{{img.height}} × {{img.width}}", lines: ["Height: {{img.height}} pixels", "Width: {{img.width}} pixels"] },
  {
    id: "cut",
    label: "Patches",
    op: "cut into squares",
    out: "{{perSide.h}} × {{perSide.w}} grid",
    lines: ["{{img.height}} / {{img.patch}} = {{perSide.h}}", "{{img.width}} / {{img.patch}} = {{perSide.w}}"],
  },
  { id: "tok", label: "Tokens", op: "one token per patch", out: "{{perImage}} per image", lines: ["{{perSide.h}} × {{perSide.w}} = {{perImage}}"] },
  { id: "many", label: "Images", op: "add every image", out: "{{total}} tokens", lines: ["{{img.images}} × {{perImage}} = {{total}}"] },
  {
    id: "join",
    label: "Join",
    op: "add the text tokens",
    out: "{{total}} + text",
    lines: ["Image tokens: {{total}}", "Text: {{question}}"],
  },
  { id: "net", label: "Transformer", op: "read the sequence", out: "{{total}} + text in", lines: ["Image tokens in: {{total}}", "Text tokens in: those of the question"] },
  { id: "moe", label: "Router (in a layer)", op: "pick experts inside a layer", out: "{{moe.topK}} of {{moe.experts}}", lines: ["{{moe.topK}} / {{moe.experts}} = {{n.moe.fraction}}"] },
];

// Packet on each arrow = the live values handed to the next box.
const PACKETS = ["pixels", "{{perSide.h}} × {{perSide.w}} patches", "{{perImage}} tokens", "{{total}} tokens", "image and text tokens", "token vectors"];

// Panel shown at each step: the image, the token bars, the joined sequence, the experts.
const PANEL = [0, 0, 1, 1, 2, 2, 3];

// Both variants share one cell: the cell keeps the taller one, so nothing moves when the step changes.
function Swap({ at, children }) {
  return (
    <div className="u931-swap">
      {children.map((c, i) => (
        <div key={i} data-on={i === at ? "" : undefined} aria-hidden={i === at ? undefined : "true"}>
          {c}
        </div>
      ))}
    </div>
  );
}

/** See-it figure for 9.3.1: the worked image stage by stage, then the router, with the grid, bars and boxes drawn beneath the flow. */
export default function See931({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const v = values;
  const panel = PANEL[at];
  const on = (k) => ({ "data-on": panel === k ? "" : undefined, "aria-hidden": panel === k ? undefined : "true" });
  const parts = Array.from({ length: v.img.images }, (_, i) => ({ id: `Image ${i + 1}`, text: `${v.perImage} patch tokens` }));
  const one = [{ label: "One image", value: v.perImage, text: String(v.perImage) }];
  const all = [...one, { label: `${v.img.images} images`, value: v.total, text: String(v.total) }];
  const counts = { rows: v.perSide.h, cols: v.perSide.w };

  return (
    <div className="u931-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={values} animate={animate} label="One image turned into tokens and read by a shared Transformer, seven stages" />
      {/* The sizer holds every panel in one cell, so the controls above and below never move. */}
      <div className="u931-panels">
        <div className="u931-panel" {...on(0)}>
          <PatchGrid {...counts} cut={at >= 1} label={at >= 1 ? `The ${v.img.height} by ${v.img.width} image cut into ${v.perSide.h} by ${v.perSide.w} patches` : `The ${v.img.height} by ${v.img.width} image, not yet cut`} />
          <Swap at={at >= 1 ? 1 : 0}>
            {[
              <p key="a" className="u931-out">{`Image: ${v.img.height} × ${v.img.width} pixels`}</p>,
              <p key="b" className="u931-out">{`${v.perSide.h} × ${v.perSide.w} patches of ${v.img.patch} × ${v.img.patch} pixels`}</p>,
            ]}
          </Swap>
          <p className="u931-hint">The image is illustrative.</p>
        </div>
        <div className="u931-panel" {...on(1)}>
          <Swap at={at >= 3 ? 1 : 0}>
            {[
              <ValueBars key="a" groups={[{ bars: one }]} max={v.total} label="Tokens for one image" animate={animate} />,
              <ValueBars key="b" groups={[{ bars: all }]} max={v.total} label="Tokens for one image and for all the images" animate={animate} />,
            ]}
          </Swap>
          <p className="u931-hint">The image and its size are illustrative.</p>
        </div>
        <div className="u931-panel" {...on(2)}>
          <Swap at={at >= 5 ? 1 : 0}>
            {[
              <p key="a" className="u931-out">Tokens joined into one sequence</p>,
              <p key="b" className="u931-out">Sequence read by one shared Transformer</p>,
            ]}
          </Swap>
          <Rows label="Parts of the sequence" items={[...parts.map((p) => ({ id: p.id, words: p.text })), { id: "Text", words: `${v.question} (its own tokens)` }]} />
          <p className="u931-hint">The image and the question are illustrative.</p>
        </div>
        <div className="u931-panel" {...on(3)}>
          <Experts count={v.moe.experts} k={v.moe.topK} label={`${v.moe.experts} experts, ${v.moe.topK} active`} />
          <p className="u931-out">
            <code>{`${v.moe.topK} / ${v.moe.experts} = ${v.n.moe.fraction}`}</code>
          </p>
          <p className="u931-hint">The boxes show how many experts run, not which. The number of experts is illustrative.</p>
        </div>
      </div>
    </div>
  );
}
