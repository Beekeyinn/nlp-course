import { useRef, useState } from "react";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import PromptStack from "./prompt-stack.jsx";
import TokenBars from "./token-bars.jsx";
import "./u6-1-4-intuition.css";

const BIG_N = 2; // Shift + arrow on examples
const BIG_W = 4; // Shift + arrow on window, in steps

// Live summary for the sr-only region.
function speak(n, w, v) {
  const row = v.wins[w];
  const cell = v.grid[n][w];
  const state = cell.spare >= 0 ? `fits with ${cell.spare} tokens spare` : `is over the window by ${-cell.spare} tokens`;
  return `${n} examples in a window of ${row.window} tokens: the prompt with the reserve uses ${cell.used} tokens and ${state}. At most ${row.fit} examples fit.`;
}

/** Intuition figure for 6.1.4: examples and window sliders drive the prompt stack, the fit count and the toy class bars. */
export default function Intuition614({ values }) {
  const { wins, byK } = values;
  const first = wins[0].window;
  const step = wins[1].window - first;
  const last = wins.at(-1).window;
  const startW = Math.max(0, wins.findIndex((r) => r.window === values.window));
  const maxN = byK.length - 1;
  const startN = Math.min(maxN, values.k);

  const [n, setN] = useState(startN);
  const [w, setW] = useState(startW);
  const [heard, setHeard] = useState({ n: startN, w: startW }); // what the live region speaks
  const now = useRef({ n: startN, w: startW });
  const pa = usePointerAnnounce(() => setHeard({ ...now.current }));

  // A drag moves a value every frame; the live region speaks once the pointer is released.
  const apply = (next) => {
    now.current = next;
    setN(next.n);
    setW(next.w);
    if (!pa.hold()) setHeard(next);
  };

  const snapW = (x) => Math.min(last, Math.max(first, Math.round((x - first) / step) * step + first));
  const row = wins[w];
  const cell = values.grid[n][w];
  const b = byK[n];
  const state = cell.spare >= 0 ? `Fits, ${cell.spare} tokens spare` : `Over the window by ${-cell.spare} tokens`;

  return (
    <div className="u614" ref={pa.ref} role="group" aria-label="A prompt with a chosen number of examples in a chosen window, and the toy model's answer">
      <div className="u614-controls">
        <NumberSlider label="Examples in the prompt" name="Number of examples" value={n} onChange={(v) => apply({ n: v, w: now.current.w })} min={0} max={maxN} whole big={BIG_N} />
        <NumberSlider
          label="Context window (tokens)"
          name="Context window"
          value={row.window}
          onChange={(v) => apply({ n: now.current.n, w: Math.round((snapW(v) - first) / step) })}
          min={first}
          max={last}
          step={step}
          whole
          onStep
          snap={snapW}
          big={BIG_W * step}
        />
      </div>

      <ul className="u614-facts">
        <li>
          Prompt tokens: <span className="u614-num">{b.total}</span>
        </li>
        <li>
          With the reserve: <span className="u614-num">{cell.used}</span> of <span className="u614-num">{row.window}</span>
        </li>
        <li>
          Room for examples: <span className="u614-num">{row.room}</span>
        </li>
        <li>
          Most examples that fit: <span className="u614-num">{row.fit}</span>
        </li>
        <li>
          Status: <strong>{state}</strong>
        </li>
      </ul>

      <div className="u614-cols">
        <PromptStack segments={values.stacks[n]} window={row.window} reserve={values.reserve} label={`Prompt with ${n} examples in a ${row.window}-token window`} />
        <TokenBars tokens={values.s.classes} probs={b.probs} chosen={b.top} label={`Toy next-token probabilities with ${n} examples`} />
      </div>

      <p className="u614-hint">Drag a slider or type a value. Shift with an arrow key moves further. The toy distribution is hand-made: read the direction of change. The weights are the same at every setting.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard.n, heard.w, values)}
      </p>
    </div>
  );
}
