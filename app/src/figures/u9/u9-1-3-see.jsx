import { Matrix } from "../Matrix.jsx";
import { StageFlow } from "../StageFlow.jsx";
import CurvePlot from "./curve-plot.jsx";
import "./u9-1-3-intuition.css";
import { cap, trim4 as show } from "../../subjects/u9-shared.js";

const LAST = 7;

// op = what the box does (until its step is reached); out = its live result (plain text); lines = the values in its dialog.
const STAGES = [
  { id: "rec", label: "Records", op: "read the table", out: "{{count}} records", lines: ["{{t.rec.0}}", "{{t.rec.1}}", "{{t.rec.2}}", "{{t.rec.3}}", "{{t.rec.4}}", "{{t.rec.5}}"] },
  {
    id: "cols",
    label: "Columns",
    op: "pick the identifying columns",
    out: "{{ageN}} bands, {{postN}} postcodes",
    lines: ["Age bands seen: {{t.ages}}", "Postcodes seen: {{t.posts}}"],
  },
  { id: "group", label: "Group", op: "group identical rows", out: "sizes {{t.sizesBefore}}", lines: ["{{t.before.0}}", "{{t.before.1}}", "{{t.before.2}}"] },
  {
    id: "k0",
    label: "Find k",
    op: "take the smallest group",
    out: "k = {{kBefore}}",
    lines: ["k = min({{t.sizesBefore}}) = {{kBefore}}", "Smallest group: {{t.smallestBefore}}"],
  },
  {
    id: "widen",
    label: "Widen",
    op: "widen both columns",
    out: "{{wideAge}}, {{wideCode}}",
    lines: ["Age band: {{ageFrom.0}} and {{ageFrom.1}} become {{wideAge}}", "Postcode: {{t.postFrom}} become {{wideCode}}"],
  },
  { id: "regroup", label: "Group again", op: "group the new rows", out: "sizes {{t.sizesAfter}}", lines: ["{{t.after.0}}", "{{t.after.1}}"] },
  {
    id: "k1",
    label: "Find k again",
    op: "take the smallest group",
    out: "k = {{kAfter}}",
    lines: ["k = min({{t.sizesAfter}}) = {{kAfter}}"],
  },
  {
    id: "noise",
    label: "Noise",
    op: "sensitivity / ε",
    out: "scale {{n.scale.0}}, {{n.scale.1}}",
    lines: ["Sensitivity of a count: {{sens}}", "ε = {{n.eps.0}}: {{sens}} / {{n.eps.0}} = {{n.scale.0}}", "ε = {{n.eps.1}}: {{sens}} / {{n.eps.1}} = {{n.scale.1}}"],
  },
];

// Packet on each arrow = the live values handed to the next box.
const PACKETS = ["{{count}} records", "columns", "sizes {{t.sizesBefore}}", "k = {{kBefore}}", "wider columns", "sizes {{t.sizesAfter}}", "k = {{kAfter}}"];

// Panel shown at each step: records, before sizes, widened values, after sizes, noise curves.
const PANEL = [0, 0, 1, 1, 2, 3, 3, 4];


// Records table: sized = group size column on, widened = both columns widened.
function Records({ values, widened, sized, caption }) {
  const c = values.combos[widened ? 3 : 0];
  const columns = sized ? ["Age band", "Postcode", "Group size"] : ["Age band", "Postcode"];
  const rows = c.rows.map((r) => ({ label: r.id, cells: sized ? [r.age, r.post, r.sizeText] : [r.age, r.post] }));
  return <Matrix caption={caption} corner="Record" columns={columns} rows={rows} />;
}

/** See-it figure for 9.1.3: the six records stage by stage, then the noise scale of a count query. */
export default function See913({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const panel = PANEL[at];
  const { curve } = values;
  const a = curve.stops[curve.start];
  const b = curve.stops[curve.ref];
  const on = (i) => (panel === i ? "" : undefined);
  const hide = (i) => (panel === i ? undefined : "true");

  return (
    <div className="u913-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={values} animate={animate} label={`Privacy of ${values.t.countWord} records and a count query, eight stages`} />
      {/* The sizer holds every panel in one cell, so the controls above and below never move. */}
      <div className="u913-panels">
        <div className="u913-panel" data-on={on(0)} aria-hidden={hide(0)}>
          <Records values={values} caption={`${cap(values.t.countWord)} illustrative records`} />
        </div>
        <div className="u913-panel" data-on={on(1)} aria-hidden={hide(1)}>
          <Records values={values} sized caption="The same records with the size of each group" />
        </div>
        <div className="u913-panel" data-on={on(2)} aria-hidden={hide(2)}>
          <Records values={values} widened caption="The records after both columns are widened" />
        </div>
        <div className="u913-panel" data-on={on(3)} aria-hidden={hide(3)}>
          <Records values={values} widened sized caption="The widened records with the size of each group" />
        </div>
        <div className="u913-panel" data-on={on(4)} aria-hidden={hide(4)}>
          <p className="u913-out">
            <code>{a.text}</code>, <code>{b.text}</code>
          </p>
          <CurvePlot
            series={[
              { name: `ε = ${show(a.eps)}`, points: a.points },
              { name: `ε = ${show(b.eps)}`, points: b.points },
            ]}
            marks={[{ series: `ε = ${show(a.eps)}`, x: 0, y: a.peak, text: `peak ${show(a.peak)}` }]}
            x={{ label: "noise added to the count", min: curve.x.min, max: curve.x.max, format: show }}
            y={{ label: "density", min: 0, max: curve.yMax, format: show }}
            label="Density of the Laplace noise for the two privacy budgets of the worked query"
          />
          <p className="u913-hint">The count query is illustrative.</p>
        </div>
      </div>
    </div>
  );
}
