import { useRef, useState } from "react";
import { beamSearch, greedyDecode } from "../../../../js/core/decoding.js";
import { fmt } from "../../../../js/ui/format.js";
import { Matrix } from "../Matrix.jsx";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u3-4-2-beam.css";

const K = { min: 1, max: 3, big: 1 };
const KEYS = ["1", "2", "3"];
const snapK = (x) => Math.min(K.max, Math.max(K.min, Math.round(x)));
const words = (h) => h.tokens.join(" ");

// Search results for one beam width; null when the table is missing or has no row for a prefix.
function search(table, maxLen, k) {
  try {
    return { greedy: greedyDecode(table, maxLen), beam: beamSearch(table, k, maxLen) };
  } catch {
    return null;
  }
}

/** Beam panel: pick the width, see which sentences each step keeps, then greedy and beam side by side. */
export default function Beam342({ values }) {
  const table = values?.decodeTable;
  const maxLen = Number.isInteger(values?.decodeLen) ? values.decodeLen : 2;
  const startK = Number.isInteger(values?.bm?.k) ? snapK(values.bm.k) : 2;
  const [k, setK] = useState(startK);
  const [heard, setHeard] = useState(startK);
  const now = useRef(startK);
  const pa = usePointerAnnounce(() => setHeard(now.current));
  const apply = (v) => {
    now.current = v;
    setK(v);
    if (!pa.hold()) setHeard(v);
  };

  const run = table ? search(table, maxLen, k) : null;
  if (!run) return <p className="u342b-empty">The decoding table is not available.</p>;
  const { greedy, beam } = run;
  const said = search(table, maxLen, heard);

  const stepTables = beam.steps.map((st, n) => {
    const kept = new Set(st.kept.map(words));
    const last = n === beam.steps.length - 1;
    return {
      caption: `Step ${n + 1}: sentences scored, best first`,
      highlight: last ? { row: 0, col: 0 } : undefined,
      rows: st.candidates.map((h) => ({
        label: words(h),
        cells: [fmt(h.prob), kept.has(words(h)) ? (h.done ? "Kept, finished" : "Kept") : "Dropped"],
      })),
    };
  });

  const compare = [
    { label: "Sentences kept per step", cells: ["1", String(k)] },
    { label: "Forward passes per step", cells: ["1", String(k)] },
    { label: "Sentence found", cells: [words({ tokens: greedy.tokens }), words(beam.best)] },
    { label: "Its probability", cells: [fmt(greedy.prob), fmt(beam.best.prob)] },
    { label: "Most probable sentence guaranteed?", cells: ["No", "No, but it searches more"] },
    { label: "Weak point", cells: ["An early wrong word cannot be undone", "Favours short outputs unless the length is normalised"] },
  ];

  return (
    <div className="u342b" ref={pa.ref} role="group" aria-label="Greedy decoding and beam search on a small table">
      <NumberSlider
        label="Beam width"
        name="Beam width"
        value={k}
        onChange={apply}
        min={K.min}
        max={K.max}
        step={1}
        big={K.big}
        whole
        snap={snapK}
        partial={(t) => KEYS.some((g) => g.startsWith(t.trim()))}
      />
      {stepTables.map((st) => (
        <Matrix key={st.caption} caption={st.caption} columns={["Probability", "Status"]} rows={st.rows} highlight={st.highlight} corner="Sentence" />
      ))}
      <Matrix caption="Greedy decoding and beam search compared" columns={["Greedy", `Beam search, width ${k}`]} rows={compare} corner="Criterion" />
      <p className="u342b-hint">Drag the slider or type 1, 2 or 3. Shift with an arrow key moves by {K.big}. Width 1 gives the greedy answer.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said
          ? `Beam width ${heard}. Greedy: ${said.greedy.tokens.join(" ")}, probability ${fmt(said.greedy.prob)}. Beam: ${words(said.beam.best)}, probability ${fmt(said.beam.best.prob)}.`
          : ""}
      </p>
    </div>
  );
}
