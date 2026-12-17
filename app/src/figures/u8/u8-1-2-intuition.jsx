import { useRef, useState } from "react";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "../u7/value-bars.jsx";
import "./u8-1-2-intuition.css";

const NONE = "no word pairs";
// "3/5 = 0.6"; no n-grams at all gives 0 by the core's rule, so say why.
const ratio = (o, shown, none) => (o.total === 0 ? `0 (${none})` : `${o.clipped}/${o.total} = ${shown}`);

/** Intuition 8.1.2: copies of one word show clipping; candidate length shows the brevity penalty. */
export default function Intuition812({ values }) {
  const { copies, lens, ctl, n, t } = values;
  const [k, setK] = useState(ctl.copies);
  const [c, setC] = useState(ctl.length);
  const [heard, setHeard] = useState({ k: ctl.copies, c: ctl.length }); // live region value
  const now = useRef({ k: ctl.copies, c: ctl.length });
  const pa = usePointerAnnounce(() => setHeard({ ...now.current }));

  // Drag: speak on release.
  const apply = (next) => {
    now.current = { ...now.current, ...next };
    if (!pa.hold()) setHeard({ ...now.current });
  };

  const row = copies.rows[k - 1];
  const nrow = n.copies.rows[k - 1];
  const len = lens[c - 1];
  const nlen = n.lens[c - 1];
  const copyBars = [
    { label: "Naive P1", value: row.naive, text: `${row.naiveMatches}/${row.total} = ${nrow.naive}` },
    { label: "Clipped P1", value: row.p, text: `${row.clipped}/${row.total} = ${nrow.p}` },
  ];
  const lenBars = [
    { label: "P1", value: len.p1.p, text: ratio(len.p1, nlen.p1.p, "no words") },
    { label: "P2", value: len.p2.p, text: ratio(len.p2, nlen.p2.p, NONE) },
    { label: "BP", value: len.bp, text: nlen.bp },
    { label: "BLEU-2", value: len.bleu, text: nlen.bleu },
  ];
  const hr = n.copies.rows[heard.k - 1];
  const hl = n.lens[heard.c - 1];
  const saidCopies = `${heard.k} ${heard.k === 1 ? "copy" : "copies"} of ${copies.word}: naive precision ${hr.naive}, clipped precision ${hr.p}.`;
  const saidLength = `Candidate length ${heard.c}: BP ${hl.bp}, BLEU-2 ${hl.bleu}.`;

  return (
    <div className="u812" ref={pa.ref} role="group" aria-label="Clipping and the brevity penalty">
      <div className="u812-part" role="group" aria-label="Copies of one word">
        <NumberSlider
          label={`Copies of the word ${copies.word}`}
          name="Copies"
          value={k}
          onChange={(v) => {
            setK(v);
            apply({ k: v });
          }}
          min={1}
          max={copies.max}
          step={1}
          whole
          onStep
          big={2}
          hint="Drag, type a whole number, or use arrow keys. Shift with an arrow moves further."
        />
        <p className="u812-line">
          Candidate: <code>{Array(k).fill(copies.word).join(" ")}</code> ({k} {k === 1 ? "word" : "words"}). Reference: <code>{t.q1.ref}</code>.
        </p>
        <ValueBars groups={[{ bars: copyBars }]} max={1} label="Naive and clipped unigram precision" />
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {saidCopies}
        </p>
      </div>
      <div className="u812-part" role="group" aria-label="Candidate length">
        <NumberSlider
          label="Candidate length |cand|, in words"
          name="Candidate length"
          value={c}
          onChange={(v) => {
            setC(v);
            apply({ c: v });
          }}
          min={1}
          max={lens.length}
          step={1}
          whole
          onStep
          big={2}
          hint="Drag, type a whole number, or use arrow keys. Shift with an arrow moves further."
        />
        <p className="u812-line">
          Candidate: <code>{len.text}</code> ({c} of {lens.length} words). Reference: <code>{t.wk.ref}</code>, r = {len.r}.
        </p>
        <ValueBars groups={[{ bars: lenBars }]} max={1} label="Precisions, brevity penalty and BLEU-2" />
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {saidLength}
        </p>
      </div>
    </div>
  );
}
