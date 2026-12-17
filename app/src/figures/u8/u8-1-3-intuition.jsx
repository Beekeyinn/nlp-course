import { useId, useState } from "react";
import { evalTokens, lcsTable } from "../../../../js/core/evaluation.js";
import { bleuRun, rougeRun, trim4 as show } from "../../subjects/u8-shared.js";
import TokenMatch from "../u7/token-match.jsx";
import ValueBars from "../u7/value-bars.jsx";
import "./u8-1-3-intuition.css";


/** Intuition figure for 8.1.3: switch candidate words off or swap two, and watch ROUGE and BLEU move. */
export default function Intuition813({ values }) {
  const uid = useId();
  const { words, swap, off } = values.build;
  const [keep, setKeep] = useState(() => words.map((_, i) => !off.includes(i)));
  const [swapped, setSwapped] = useState(false);

  // keep is by reference index, so a word stays on or off when two words swap places.
  // Display order = reference order, two words exchanged when swapped; idx[i] = the reference index shown at place i.
  const idx = words.map((_, i) => i);
  if (swapped) [idx[swap[0]], idx[swap[1]]] = [idx[swap[1]], idx[swap[0]]];
  const order = idx.map((j) => words[j]);
  const kept = order.filter((_, i) => keep[idx[i]]);

  const ref = words.join(" ");
  const cand = kept.join(" ");
  const r = rougeRun({ ref, cand });
  const b = bleuRun({ cand, refs: [ref], N: 2 });
  const pairs = lcsTable(evalTokens(ref), evalTokens(cand)).matches.map(([i, j]) => [i - 1, j - 1]);

  const bar = (label, v) => ({ label, value: v, text: show(v) });
  const groups = [
    {
      title: "ROUGE",
      bars: [bar("ROUGE-1 recall", r.r1.recall), bar("ROUGE-2 recall", r.r2.recall), bar("ROUGE-L recall", r.l.recall), bar("ROUGE-L precision", r.l.precision), bar("ROUGE-L F1", r.l.f)],
    },
    { title: "BLEU, for contrast", bars: [bar("BLEU-2", b.bleu)] },
  ];
  const said = kept.length
    ? `Candidate: ${cand}. ROUGE-1 recall ${show(r.r1.recall)}, ROUGE-2 recall ${show(r.r2.recall)}, ROUGE-L recall ${show(r.l.recall)}, precision ${show(r.l.precision)}, F1 ${show(r.l.f)}. BLEU-2 ${show(b.bleu)}.`
    : "The candidate is empty: every score is 0.";
  const flip = (i) => setKeep((cur) => cur.map((v, k) => (k === i ? !v : v)));

  return (
    <div className="u813" role="group" aria-label="Build a candidate from the reference words and score it">
      <p className="u813-note">
        <strong>Illustrative candidate.</strong> The reference stays fixed. Switch words off or swap two of them to change the candidate.
      </p>
      <fieldset className="u813-pick">
        <legend className="u813-legend">Candidate words to keep</legend>
        <div className="u813-opts">
          {order.map((w, i) => (
            <label key={idx[i]} className="u813-opt">
              <input type="checkbox" name={`${uid}-w${idx[i]}`} checked={keep[idx[i]]} onChange={() => flip(idx[i])} />
              <span className="sr-only">{`Word ${i + 1}: `}</span>
              {w}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="u813-opt u813-swap">
        <input type="checkbox" name={`${uid}-swap`} checked={swapped} onChange={(e) => setSwapped(e.target.checked)} />
        {`Swap ${words[swap[0]]} and ${words[swap[1]]}`}
      </label>
      <TokenMatch
        rows={[
          { role: "reference", tokens: words },
          { role: "candidate", tokens: kept },
        ]}
        matches={pairs}
        counts={{ matched: pairs.length, top: words.length, bottom: kept.length }}
        matchLabel="LCS words"
        ratios={[
          { label: "Recall", value: show(r.l.recall) },
          { label: "Precision", value: show(r.l.precision) },
          { label: "F1", value: show(r.l.f) },
        ]}
        label="Reference and candidate, with the longest common subsequence linked"
      />
      <ValueBars groups={groups} max={1} label="ROUGE scores and BLEU-2 of the candidate" animate />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said}
      </p>
    </div>
  );
}
