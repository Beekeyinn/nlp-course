import { useRef, useState } from "react";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "../u7/value-bars.jsx";
import OutcomeTable from "./outcome-table.jsx";
import { cap, minus, signed, snapTo, WORD } from "../../subjects/u8-shared.js";
import "./u8-3-2-intuition.css";

const finite = (x) => (Number.isFinite(x) ? x : null);
const verdict = (ok, tol) => (ok === null ? "not defined" : ok ? `within ${tol}` : `outside ${tol}`);

/** Intuition 8.3.2: a threshold over two groups' scored people, and group B's base rate against the forced false positive rate. */
export default function Intuition832({ values }) {
  const { thr, imp, tol, n } = values;
  const [cut, setCut] = useState(thr.start.cut);
  const [base, setBase] = useState(imp.rows[imp.startAt].base);
  const [heard, setHeard] = useState({ cut: thr.start.cut, base: imp.rows[imp.startAt].base }); // live region value
  const now = useRef({ cut: thr.start.cut, base: imp.rows[imp.startAt].base });
  const pa = usePointerAnnounce(() => setHeard({ ...now.current }));

  // Drag: speak on release.
  const apply = (next) => {
    now.current = { ...now.current, ...next };
    if (!pa.hold()) setHeard({ ...now.current });
  };
  const snapCut = snapTo(thr.min, thr.max, thr.step);
  const snapBase = snapTo(imp.min, imp.max, imp.step);

  const rowAt = (c) => {
    const i = Math.round((c - thr.min) / thr.step);
    return { r: thr.rows[i], m: n.thr.rows[i] };
  };
  const fprAt = (x) => {
    const i = Math.round((x - imp.min) / imp.step);
    return { r: imp.rows[i], m: n.imp.rows[i] };
  };

  const { r, m } = rowAt(cut);
  const b = fprAt(base);
  const hr = rowAt(heard.cut);
  const hb = fprAt(heard.base);

  // One metric: bar per group, bracket for the gap when both rates exist.
  const metric = (title, key, gapKey, okKey) => {
    const [a, c] = [r.rA[key], r.rB[key]];
    const gap = r.gaps[gapKey];
    const both = Number.isFinite(a) && Number.isFinite(c);
    return {
      groups: [
        {
          title,
          bars: [
            { label: "Group A", value: finite(a), text: Number.isFinite(a) ? m.rA[key] : "not defined" },
            { label: "Group B", value: finite(c), text: Number.isFinite(c) ? m.rB[key] : "not defined" },
          ],
        },
      ],
      bracket: both ? { from: 0, to: 1, word: "gap", text: `${signed(gap)}, ${verdict(r.ok[okKey], n.tol)}` } : undefined,
      label: `${title}, group A against group B`,
    };
  };
  const metrics = [
    metric("Selection rate", "selection", "demographicParity", "demographicParity"),
    metric("True positive rate", "tpr", "equalOpportunity", "equalOpportunity"),
    metric("False positive rate", "fpr", "fprGap", "fprGap"),
    metric("Precision", "ppv", "predictiveParity", "predictiveParity"),
  ];

  const caption = (g) => `Group ${g} at threshold ${r.cut.toFixed(2)}, shading scaled within this table`;
  const saidCut = minus(`Threshold ${hr.m.cut}. Selection rates ${hr.m.rA.selection} and ${hr.m.rB.selection}, gap ${hr.m.gaps.demographicParity}. True positive rates ${hr.m.rA.tpr} and ${hr.m.rB.tpr}, gap ${hr.m.gaps.equalOpportunity}.`);
  const saidBase = `Group B base rate ${hb.m.base}: forced false positive rates ${n.imp.fprA} and ${hb.m.fpr}.`;
  const people = r.rA.n === r.rB.n ? `${cap(WORD[r.rA.n])} people in each group` : `${r.rA.n} and ${r.rB.n} people in the two groups`;

  return (
    <div className="u832" ref={pa.ref} role="group" aria-label="Two groups scored at one threshold, and the false positive rate forced by base rates">
      <div className="u832-part" role="group" aria-label="Threshold over two groups">
        <p className="u832-note">
          <strong>Illustrative scores.</strong> {people}, each with a made-up model score and a true label.
        </p>
        <NumberSlider
          label="Decision threshold"
          name="Threshold"
          value={cut}
          onChange={(v) => {
            setCut(v);
            apply({ cut: v });
          }}
          min={thr.min}
          max={thr.max}
          step={thr.step}
          onStep
          snap={snapCut}
          format={(v) => v.toFixed(2)}
          big={0.2}
          hint="Drag, type a value, or use arrow keys. Shift with an arrow moves further."
        />
        <div className="u832-pair">
          <OutcomeTable caption={caption("A")} counts={r.A} />
          <OutcomeTable caption={caption("B")} counts={r.B} />
        </div>
        <div className="u832-bars">
          {metrics.map((x) => (
            <ValueBars key={x.label} groups={x.groups} bracket={x.bracket} max={1} label={x.label} animate />
          ))}
        </div>
        <p className="u832-line">
          Equalised odds gap, the larger of the two rate gaps: {m.gaps.equalisedOdds}, {verdict(r.ok.equalisedOdds, n.tol)}.
        </p>
        <p className="u832-line">
          Four-fifths ratio, lower selection rate over higher: {m.gaps.disparateImpact}, {r.ok.fourFifths === null ? "not defined" : r.ok.fourFifths ? "passes" : "fails"} against {n.rule.fourFifths}.
        </p>
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {saidCut}
        </p>
      </div>
      <div className="u832-part" role="group" aria-label="Base rate of group B">
        <NumberSlider
          label="Base rate of group B (illustrative)"
          name="Base rate of group B"
          value={base}
          onChange={(v) => {
            setBase(v);
            apply({ base: v });
          }}
          min={imp.min}
          max={imp.max}
          step={imp.step}
          onStep
          snap={snapBase}
          format={(v) => v.toFixed(2)}
          big={0.2}
          hint="Drag, type a value, or use arrow keys. Shift with an arrow moves further."
        />
        <ValueBars
          groups={[
            {
              title: `False positive rate forced when TPR = ${n.imp.tpr} and PPV = ${n.imp.ppv} in both groups`,
              bars: [
                { label: `Group A, base rate ${n.imp.baseA}`, value: imp.fprA, text: n.imp.fprA },
                { label: `Group B, base rate ${b.m.base}`, value: b.r.fpr, text: b.m.fpr },
              ],
            },
          ]}
          bracket={{ from: 0, to: 1, word: "gap", text: `A minus B ${signed(b.r.gap)}` }}
          max={1}
          label="False positive rate forced on each group"
          animate
        />
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {saidBase}
        </p>
      </div>
    </div>
  );
}
