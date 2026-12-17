import { Fragment, useId, useRef, useState } from "react";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "../u7/value-bars.jsx";
import TallyList from "./tally-list.jsx";
import "./u9-2-1-intuition.css";

const BIG = 0.1; // Shift + arrow step

/** Intuition for 9.2.1: tick the claims the source supports, then set two pipeline stages; faithfulness and the chain follow. */
export default function Intuition921({ values }) {
  const uid = useId();
  const { claims, total, combos, grid, n, stage, verdicts } = values;
  const { stops } = grid;
  const lo = stops[0];
  const hi = stops.at(-1);
  const last = stops.length - 1;
  // Slider value -> nearest stop index; stop index -> stop value.
  const toIndex = (v) => Math.min(last, Math.max(0, Math.round(((v - lo) / (hi - lo)) * last)));
  const snap = (v) => stops[toIndex(v)];

  const [mask, setMask] = useState(values.mask);
  const [at, setAt] = useState(grid.start); // [retrieval index, generation index]
  const [heard, setHeard] = useState(grid.start); // live region copy: held while a pointer drags
  const now = useRef(grid.start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  const apply = (which) => (v) => {
    const next = which === 0 ? [toIndex(v), now.current[1]] : [now.current[0], toIndex(v)];
    now.current = next;
    setAt(next);
    if (!pa.hold()) setHeard(next);
  };
  const toggle = (i) => setMask((m) => m ^ (1 << i));

  const c = combos[mask];
  const stageSay = (idx) => {
    const [r, g] = idx;
    return `Retrieval ${n.grid.stops[r]}, generation ${n.grid.stops[g]}, faithful answer ${n.grid.chain[r][g]}.`;
  };

  const [ri, gi] = at;
  const r = stops[ri];
  const g = stops[gi];
  const both = grid.chain[ri][gi];
  const { weaker, bars } = stage[ri][gi];
  const stageLine =
    (weaker === 0 ? "Retrieval is the weaker stage. " : weaker === 1 ? "Generation is the weaker stage. " : "The two stages are equally reliable. ") +
    (both < Math.min(r, g) - 1e-9 ? "The faithful answer is lower than either." : "The faithful answer equals the weaker stage.");
  const claimSay = `Claims supported: ${c.supported} of ${total}. Faithfulness ${n.combos[mask].faith}, hallucination rate ${n.combos[mask].rate}.`;

  return (
    <div className="u921" ref={pa.ref} role="group" aria-label="Judge the claims of an answer, then multiply two pipeline stages">
      <fieldset className="u921-pick">
        <legend className="u921-legend">Which claims does the source support?</legend>
        <div className="u921-opts">
          {claims.map((text, i) => (
            <Fragment key={i}>
              <label className="u921-opt">
                <input type="checkbox" name={`${uid}-${i}`} checked={Boolean((mask >> i) & 1)} onChange={() => toggle(i)} aria-describedby={`${uid}-claim-${i}`} />
                {`Claim ${i + 1} supported`}
              </label>
              {/* Claim text, read as the checkbox's description; hidden, the tally shows it. */}
              <span id={`${uid}-claim-${i}`} hidden>
                {text}
              </span>
            </Fragment>
          ))}
        </div>
      </fieldset>
      <TallyList
        label="Claims of the answer, each marked supported or not supported"
        hitLabel="Supported"
        items={claims.map((text, i) => ({ text: `${i + 1}. ${text}`, verdict: (mask >> i) & 1 ? "yes" : "no" }))}
        verdicts={verdicts}
        counts={{ hit: c.supported, total }}
        ratio={{ label: "Faithfulness", text: n.combos[mask].faith }}
      />
      <p className="u921-line">
        Hallucination rate: <code>{n.combos[mask].rate}</code>
      </p>

      <NumberSlider
        label="Retrieval right"
        name="Retrieval right"
        value={r}
        onChange={apply(0)}
        min={lo}
        max={hi}
        step={grid.step}
        onStep
        snap={snap}
        format={(v) => v.toFixed(2)}
        big={BIG}
      />
      <NumberSlider
        label="Faithful given a good passage"
        name="Faithful given a good passage"
        value={g}
        onChange={apply(1)}
        min={lo}
        max={hi}
        step={grid.step}
        onStep
        snap={snap}
        format={(v) => v.toFixed(2)}
        big={BIG}
        hint="Drag, type a value, or use arrow keys. Shift with an arrow moves further."
      />
      <ValueBars groups={[{ bars }]} max={1} label="Retrieval, generation and the faithful answer" animate />
      <p className="u921-out">{stageLine}</p>
      <p className="u921-hint">The claims and the stage reliabilities are illustrative.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {stageSay(heard)}
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {claimSay}
      </p>
    </div>
  );
}
