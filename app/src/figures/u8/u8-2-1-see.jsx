import { StageFlow } from "../StageFlow.jsx";
import ValueBars from "../u7/value-bars.jsx";
import { trim4 as show, WORD } from "../../subjects/u8-shared.js";
import "./u8-2-1-intuition.css";

const LAST = 6;

// op = job before step; out = live result; lines = dialog values
const STAGES = [
  { id: "review", label: "Review", op: "read the text", out: "{{count}} words", lines: ["Review: {{sentence.text}}", "Words: {{t.words}}"] },
  { id: "model", label: "Model", op: "predict", out: "P {{n.del.full}}", lines: ["Prediction: {{sentence.prediction}}", "P(negative) = {{n.del.full}}"] },
  { id: "explainer", label: "Explainer", op: "rank the words", out: "top: {{top}}", lines: ["Ranked words: {{t.ranking}}", "Top word: {{top}}", "The ranking is illustrative."] },
  { id: "rationale", label: "Rationale", op: "keep the top word", out: "{{top}}", lines: ["Rationale: {{top}}"] },
  {
    id: "remove",
    label: "Remove it",
    op: "run without the word",
    out: "P {{n.del.withoutTop}}",
    lines: ["Text: {{t.without}}", "P(negative) = {{n.del.withoutTop}}", "{{n.del.full}} - {{n.del.withoutTop}} = {{n.deletion.comprehensiveness}}"],
  },
  {
    id: "alone",
    label: "Keep only it",
    op: "run on the word alone",
    out: "P {{n.del.onlyTop}}",
    lines: ["Text: {{top}}", "P(negative) = {{n.del.onlyTop}}", "{{n.del.full}} - {{n.del.onlyTop}} = {{n.deletion.sufficiency}}"],
  },
  {
    id: "scores",
    label: "Scores",
    op: "compare with the full text",
    out: "{{n.deletion.comprehensiveness}}, {{n.deletion.sufficiency}}",
    lines: ["Comprehensiveness = {{n.deletion.comprehensiveness}}", "Sufficiency = {{n.deletion.sufficiency}}"],
  },
];

// packet = live value to next box
const PACKETS = ["text", "P {{n.del.full}}", "ranking", "{{top}}", "P {{n.del.withoutTop}}", "P {{n.del.onlyTop}}"];

// step -> panel: review, ranking, probs, scores
const panelOf = (at) => (at <= 1 ? 0 : at <= 3 ? 1 : at <= 5 ? 2 : 3);

/** 8.2.1 See-it: worked review stage by stage, panels beneath the flow. */
export default function See821({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const v = values;
  const { full, withoutTop, onlyTop } = v.del;
  const quoted = `“${v.top}”`;
  const bar = (label, value, reached) => ({ label, value: reached ? value : null, text: reached ? show(value) : "not run yet" });
  const probs = [bar("Full review", full, at >= 1), bar(`Without ${quoted}`, withoutTop, at >= 4), bar(`Only ${quoted}`, onlyTop, at >= 5)];
  // scores panel shows at last step only: final values
  const done = [bar("Full review", full, true), bar(`Without ${quoted}`, withoutTop, true), bar(`Only ${quoted}`, onlyTop, true)];
  const panel = panelOf(at);

  return (
    <div className="u821-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={values} animate={animate} label={`Deletion test on the worked review, ${WORD[STAGES.length]} stages`} />
      {/* one grid cell holds all panels: Next never moves */}
      <div className="u821-panels">
        <div className="u821-panel" data-on={panel === 0 ? "" : undefined} aria-hidden={panel === 0 ? undefined : "true"}>
          <ul className="u821-words" role="list" aria-label="Words of the review">
            {v.review.map((word, i) => (
              <li key={i} className="u821-word">
                {word}
              </li>
            ))}
          </ul>
          <ValueBars groups={[{ bars: [probs[0]] }]} max={1} label="Probability of negative on the full review" animate={animate} />
        </div>
        <div className="u821-panel" data-on={panel === 1 ? "" : undefined} aria-hidden={panel === 1 ? undefined : "true"}>
          <ol className="u821-rank" aria-label="Words ranked by the explainer">
            {v.ranking.map((word, i) => (
              <li key={i} className="u821-rank-item">
                <span className="u821-rank-no">{i + 1}</span>
                <span>{word}</span>
                {i === 0 && at >= 3 ? <span className="u821-chip">rationale</span> : null}
              </li>
            ))}
          </ol>
          <p className="u821-note">Illustrative: the ranking is chosen for the demo.</p>
        </div>
        <div className="u821-panel" data-on={panel === 2 ? "" : undefined} aria-hidden={panel === 2 ? undefined : "true"}>
          <p className="u821-note">Illustrative: the probabilities are chosen for the demo.</p>
          <ValueBars groups={[{ bars: probs }]} max={1} label="Probability of negative: full review, word removed, word alone" animate={animate} />
        </div>
        <div className="u821-panel" data-on={panel === 3 ? "" : undefined} aria-hidden={panel === 3 ? undefined : "true"}>
          <ValueBars
            groups={[{ bars: [done[0], done[1]] }]}
            max={1}
            bracket={{ from: 0, to: 1, text: show(v.deletion.comprehensiveness), word: "comprehensiveness" }}
            label="Drop when the word is removed"
            animate={animate}
          />
          <ValueBars
            groups={[{ bars: [done[0], done[2]] }]}
            max={1}
            bracket={{ from: 0, to: 1, text: show(v.deletion.sufficiency), word: "sufficiency" }}
            label="Drop when only the word is kept"
            animate={animate}
          />
          <p className="u821-note">Illustrative: the probabilities are chosen for the demo.</p>
        </div>
      </div>
    </div>
  );
}
