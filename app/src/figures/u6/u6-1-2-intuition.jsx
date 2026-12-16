import { useRef, useState } from "react";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import PromptStack from "./prompt-stack.jsx";
import TokenBars from "./token-bars.jsx";
import "./u6-1-2-intuition.css";

const BIG_STEP = 2; // Shift + arrow

// Live summary for the sr-only region.
function speak(n, v) {
  const b = v.byK[n];
  const top = v.s.classes[b.top];
  return `${n} examples: the prompt uses ${b.total} tokens, ${fmt(b.ratio, 2)} times the zero-shot prompt. The toy model gives ${top} the highest probability, ${fmt(b.probs[b.top])}.`;
}

/** Intuition figure for 6.1.2: example-count slider drives the prompt stack and the toy class bars. */
export default function Intuition612({ values }) {
  const max = values.byK.length - 1;
  const start = Math.min(max, Math.max(0, values.k));
  const [n, setN] = useState(start);
  const [heard, setHeard] = useState(start); // what the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag moves n every frame; the live region speaks once the pointer is released.
  const commit = (next) => {
    now.current = next;
    setN(next);
    if (!pa.hold()) setHeard(next);
  };

  const b = values.byK[n];
  return (
    <div className="u612" ref={pa.ref} role="group" aria-label="A prompt with a chosen number of examples, and the toy model's answer">
      <NumberSlider label="Examples in the prompt" name="Number of examples" value={n} onChange={commit} min={0} max={max} whole big={BIG_STEP} />

      <ul className="u612-facts">
        <li>
          Prompt tokens: <span className="u612-num">{b.total}</span>
        </li>
        <li>
          Times the zero-shot prompt: <span className="u612-num">{fmt(b.ratio, 2)}</span>
        </li>
        <li>
          Extra tokens on every call: <span className="u612-num">{b.extra}</span>
        </li>
        <li>
          Most examples that fit the window: <span className="u612-num">{values.fit}</span>
        </li>
      </ul>

      <div className="u612-cols">
        <PromptStack segments={values.stacks[n]} window={values.window} reserve={values.reserve} label={`Prompt with ${n} examples`} />
        <TokenBars tokens={values.s.classes} probs={b.probs} chosen={b.top} label={`Toy next-token probabilities with ${n} examples`} />
      </div>

      <p className="u612-hint">Drag the slider or type a number of examples. Shift with an arrow key moves by {BIG_STEP}. The toy distribution is hand-made: read the direction of change.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard, values)}
      </p>
    </div>
  );
}
