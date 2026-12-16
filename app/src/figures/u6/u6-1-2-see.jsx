import PromptStack from "./prompt-stack.jsx";
import TokenBars from "./token-bars.jsx";
import "./u6-1-2-intuition.css";

const LAST = 5;

// Stack rows shown at each step: instruction, then the examples, then the query (steps 2 and 3 hold the whole prompt).
const shown = (segments, step) => {
  if (step === 0) return segments.slice(0, 1);
  if (step === 1) return segments.filter((s) => s.role !== "query");
  return segments;
};

/** See-it figure for 6.1.2: the prompt built segment by segment, the toy answer, then the budget check. Static: honours animate by having none. */
export default function See612({ step = 0, values }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const { f, s, k, byK } = values;
  const full = values.stacks[k];
  const stackLabel = ["Prompt so far: the instruction", "Prompt so far: instruction and examples", "Prompt: instruction, examples and query", "Prompt against the window"][Math.min(at, 3)];
  const onA = at <= 3;

  return (
    <div className="u612-see">
      {/* The sizer holds the final stack hidden, so every step has one height. */}
      <div className="u612-panels">
        <div className="u612-panel" aria-hidden="true">
          <PromptStack segments={full} window={values.window} reserve={values.reserve} label="Prompt" />
        </div>
        <div className="u612-panel" data-on={onA ? "" : undefined} aria-hidden={onA ? undefined : "true"}>
          <PromptStack segments={shown(full, at)} window={values.window} reserve={values.reserve} label={stackLabel} />
        </div>
        <div className="u612-panel" data-on={at === 4 ? "" : undefined} aria-hidden={at === 4 ? undefined : "true"}>
          <div className="u612-pair">
            <TokenBars tokens={s.classes} probs={byK[0].probs} chosen={byK[0].top} label="Toy probabilities, no examples" />
            <TokenBars tokens={s.classes} probs={byK[k].probs} chosen={byK[k].top} label={`Toy probabilities, ${k} examples`} />
          </div>
        </div>
        <div className="u612-panel" data-on={at === 5 ? "" : undefined} aria-hidden={at === 5 ? undefined : "true"}>
          <div className="u612-scroll">
            <table className="u612-map">
              <caption>How many examples fit</caption>
              <tbody>
                <tr>
                  <th scope="row">Window</th>
                  <td>{f.window}</td>
                </tr>
                <tr>
                  <th scope="row">Room after instructions, query and the reserved answer</th>
                  <td>{f.room}</td>
                </tr>
                <tr>
                  <th scope="row">Tokens in one example</th>
                  <td>{f.example}</td>
                </tr>
                <tr>
                  <th scope="row">Room divided by one example</th>
                  <td>{s.fitExact}</td>
                </tr>
                <tr>
                  <th scope="row">Examples that fit, rounded down</th>
                  <td>{f.fit}</td>
                </tr>
                <tr>
                  <th scope="row">Tokens used with those examples, plus the reserve</th>
                  <td>{f.usedFull}</td>
                </tr>
                <tr>
                  <th scope="row">Tokens with one more example, plus the reserve</th>
                  <td>{f.overFull}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
