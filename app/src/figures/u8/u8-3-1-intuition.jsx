import { useRef, useState } from "react";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "../u7/value-bars.jsx";
import { round2, signed, snapTo } from "../../subjects/u8-shared.js";
import "./u8-3-1-intuition.css";

/** Intuition 8.3.1: the size and accuracy of a rare slice against the overall accuracy and its share of the errors. */
export default function Intuition831({ values }) {
  const { slider: S, slices, cases, n } = values;
  const at = (sz, ac) => {
    const i = Math.round((sz - S.size.min) / S.size.step);
    const j = Math.round((ac - S.acc.min) / S.acc.step);
    return { r: S.grid[i][j], m: n.slider.grid[i][j] };
  };
  // The overall figures need both controls, so each control's region speaks the whole sentence when that control moves.
  const sentence = ({ size: sz, acc: ac }) => {
    const { m: k } = at(sz, ac);
    return `Rare slice ${k.size} cases at accuracy ${k.acc}: overall accuracy ${k.overall}. The rare slice is ${k.t.caseShare} of the cases and ${k.t.errShare} of the errors.`;
  };
  const [size, setSize] = useState(S.size.min + S.size.startAt * S.size.step);
  const [acc, setAcc] = useState(round2(S.acc.min + S.acc.startAt * S.acc.step));
  const [said, setSaid] = useState(() => {
    const first = sentence({ size, acc });
    return { size: first, acc: first }; // live region text per control
  });
  const now = useRef({ size, acc });
  const lastKey = useRef("size");
  const speak = (key) => setSaid((p) => ({ ...p, [key]: sentence(now.current) }));
  const pa = usePointerAnnounce(() => speak(lastKey.current));

  // Drag: speak on release.
  const apply = (key, v) => {
    now.current = { ...now.current, [key]: v };
    lastKey.current = key;
    if (!pa.hold()) speak(key);
  };
  const snapSize = snapTo(S.size.min, S.size.max, S.size.step);
  const snapAcc = snapTo(S.acc.min, S.acc.max, S.acc.step);

  const { r, m } = at(size, acc);
  const common = slices[0];
  const rare = slices[1];
  const none = size === 0;

  return (
    <div className="u831" ref={pa.ref} role="group" aria-label="A rare slice and the overall accuracy">
      <p className="u831-note">
        <strong>Illustrative.</strong> The {common.name} slice stays at {n.slider.commonAccuracy} and takes the cases the {rare.name} slice leaves, out of {cases}. You set the size and accuracy of the {rare.name} slice.
      </p>
      <NumberSlider
        label="Rare slice size in cases (illustrative)"
        name="Rare slice size"
        value={size}
        onChange={(v) => {
          setSize(v);
          apply("size", v);
        }}
        min={S.size.min}
        max={S.size.max}
        step={S.size.step}
        whole
        onStep
        snap={snapSize}
        big={200}
        hint="Drag, type a value, or use arrow keys. Shift with an arrow moves further."
      />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said.size}
      </p>
      <NumberSlider
        label="Rare slice accuracy (illustrative)"
        name="Rare slice accuracy"
        value={acc}
        onChange={(v) => {
          setAcc(v);
          apply("acc", v);
        }}
        min={S.acc.min}
        max={S.acc.max}
        step={S.acc.step}
        onStep
        snap={snapAcc}
        format={(v) => v.toFixed(1)}
        big={0.5}
        hint="Drag, type a value, or use arrow keys. Shift with an arrow moves further."
      />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said.acc}
      </p>
      <div className="u831-bars">
        <ValueBars
          groups={[
            {
              title: "Accuracy by slice and overall",
              bars: [
                { label: `Common slice, ${cases - size} cases`, value: S.commonAccuracy, text: n.slider.commonAccuracy },
                { label: `Rare slice, ${size} cases`, value: none ? null : acc, text: none ? "no cases" : m.acc },
                { label: "Overall", value: r.overall, text: m.overall, mark: "overall" },
              ],
            },
          ]}
          bracket={none ? undefined : { from: 1, to: 2, word: "gap", text: `overall minus rare slice ${signed(r.gap)}` }}
          max={1}
          label="Accuracy of each slice and overall"
          animate
        />
        <ValueBars
          groups={[
            {
              title: "The rare slice: share of the cases against share of the errors",
              bars: [
                { label: "Share of cases", value: r.caseShare, text: m.t.caseShare },
                { label: "Share of errors", value: r.errShare, text: m.t.errShare },
              ],
            },
          ]}
          max={1}
          label="Rare slice share of cases and of errors"
          animate
        />
      </div>
      <p className="u831-line">{`${r.errRare} of the ${r.errTotal} errors come from the rare slice.`}</p>
    </div>
  );
}
