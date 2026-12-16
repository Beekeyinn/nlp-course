import { useRef, useState } from "react";
import { majorityVoteProb } from "../../../../js/core/prompting.js";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import { bar } from "../figureHelpers.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import TokenBars from "./token-bars.jsx";
import "./u6-1-3-intuition.css";

// p in tenths from 0.5 (at or below it a vote cannot help), n odd 1 to 9 (no ties).
const P_MIN = 0.5;
const P_MAX = 0.9;
const P_STEP = 0.1;
const N_MIN = 1;
const N_MAX = 9;
const COUNTS = [1, 3, 5, 7, 9];

// Tenths only. + 0 keeps -0 out.
const snapP = (x) => Math.min(P_MAX, Math.max(P_MIN, Math.round(x * 10) / 10)) + 0;
const LEGAL_P = Array.from({ length: Math.round((P_MAX - P_MIN) / P_STEP) + 1 }, (_, i) => snapP(P_MIN + i * P_STEP));
// Odd only: an even n has ties.
const snapN = (x) => Math.min(N_MAX, Math.max(N_MIN, 2 * Math.round((x - 1) / 2) + 1));
const parseN = (text) => {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return null;
  const v = Number(t);
  return v >= N_MIN && v <= N_MAX && v % 2 === 1 ? v : null;
};

const speak = (p, n) => `Chance one chain is right ${p}. ${n} chains. The majority is right with chance ${fmt(majorityVoteProb(p, n))}.`;

/** Intuition figure: the vote on the worked chains, then two sliders for the chance a majority is right. */
export default function Intuition613({ values }) {
  const { tallyAnswers, tallyShares, n: sampled, pStart, nStart } = values;
  if (!Number.isFinite(pStart) || !Number.isFinite(nStart)) throw new Error("6.1.3 intuition: values.pStart and values.nStart are needed");
  const startP = snapP(pStart);
  const startN = snapN(nStart);
  const [p, setP] = useState(startP);
  const [n, setN] = useState(startN);
  const [heard, setHeard] = useState({ p: startP, n: startN }); // what the live region speaks
  const now = useRef({ p: startP, n: startN });
  const pa = usePointerAnnounce(() => setHeard({ ...now.current }));

  // Drag: the live region waits for release.
  const apply = (next) => {
    now.current = next;
    setP(next.p);
    setN(next.n);
    if (!pa.hold()) setHeard(next);
  };

  const major = majorityVoteProb(p, n);
  const rows = COUNTS.map((c) => ({ c, v: majorityVoteProb(p, c) }));

  return (
    <div className="u613" ref={pa.ref} role="group" aria-label="Votes and the chance the majority is right">
      <TokenBars tokens={tallyAnswers} probs={tallyShares} chosen={0} label={`Share of the ${sampled} chains behind each answer`} />

      <div className="u613-controls">
        <NumberSlider
          label="Chance one chain is right"
          name="Chance one chain is right"
          value={p}
          onChange={(v) => apply({ p: v, n: now.current.n })}
          min={P_MIN}
          max={P_MAX}
          step={P_STEP}
          onStep
          snap={snapP}
          partial={(t) => LEGAL_P.some((g) => String(g).startsWith(t.trim()))}
          big={0.2}
        />
        <NumberSlider
          label="Number of chains"
          name="Number of chains"
          value={n}
          onChange={(v) => apply({ p: now.current.p, n: v })}
          min={N_MIN}
          max={N_MAX}
          step={2}
          snap={snapN}
          parse={parseN}
          rule="an odd whole number from 1 to 9"
          big={2}
        />
      </div>

      <p className="u613-result">
        Chance the majority is right: <strong className="u613-num">{fmt(major)}</strong> with {n} {n === 1 ? "chain" : "chains"}, against <strong className="u613-num">{fmt(p, 1)}</strong> for one chain alone.
      </p>
      <div className="u613-meter">
        <svg className="u613-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <rect className="u613-track" x="0" y="0" width="100" height="8" />
          <rect className="u613-fill" x="0" y="0" width={bar(major)} height="8" />
          <line className="u613-mark" x1={bar(p)} x2={bar(p)} y1="0" y2="8" />
        </svg>
        <span className="u613-legend">The line marks one chain alone.</span>
      </div>

      <table className="u613-table">
        <caption>Chance the majority is right, at {fmt(p, 1)} per chain</caption>
        <thead>
          <tr>
            <th scope="col">Chains</th>
            <th scope="col">Majority right</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.c} data-on={r.c === n ? "" : undefined}>
              <th scope="row">
                {r.c}
                {r.c === n ? " (selected)" : ""}
              </th>
              <td className="u613-num">{fmt(r.v)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="u613-hint">
        Drag a slider or type a value. Shift with an arrow key moves further. Votes help only when one chain is right more often than not, and when the chains err independently.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard.p, heard.n)}
      </p>
    </div>
  );
}
