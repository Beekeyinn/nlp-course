import { StageFlow } from "../StageFlow.jsx";
import TokenMatch from "./token-match.jsx";
import ValueBars from "./value-bars.jsx";
import "./u7-1-4-intuition.css";

const LAST = 6;
const show = (x) => String(+x.toFixed(4)); // trimmed: 1.75, 1.25, 1

// op = what the box does (until its step is reached); out = its live result (plain text); lines = the maths in its dialog.
const STAGES = [
  { id: "doc", label: "Document", op: "read the text", out: "{{count}} sentences", lines: ["1: {{doc.0}}", "2: {{doc.1}}", "3: {{doc.2}}"] },
  {
    id: "split",
    label: "Split",
    op: "cut at full stops",
    out: "{{words.0}}, {{words.1}}, {{words.2}} words",
    lines: ["Sentence 1 has {{words.0}} words.", "Sentence 2 has {{words.1}} words.", "Sentence 3 has {{words.2}} words."],
  },
  {
    id: "stop",
    label: "Stop words",
    op: "drop common words",
    out: "{{lens.0}}, {{lens.1}}, {{lens.2}} left",
    lines: ["Sentence 1 keeps: {{t.kept.0}}", "Sentence 2 keeps: {{t.kept.1}}", "Sentence 3 keeps: {{t.kept.2}}"],
  },
  {
    id: "count",
    label: "Count",
    op: "count each word",
    out: "highest count {{maxCount}}",
    lines: ["Counted more than once: {{t.repeated}}.", "Every other word: {{once}}."],
  },
  {
    id: "score",
    label: "Score",
    op: "mean count",
    out: "{{n.scores.0}}, {{n.scores.1}}, {{n.scores.2}}",
    lines: ["Sentence 1: {{sums.0}} / {{lens.0}} = {{n.scores.0}}", "Sentence 2: {{sums.1}} / {{lens.1}} = {{n.scores.1}}", "Sentence 3: {{sums.2}} / {{lens.2}} = {{n.scores.2}}"],
  },
  { id: "pick", label: "Pick", op: "highest score", out: "sentence {{bestNo}}", lines: ["Highest score {{n.bestScore}}: sentence {{bestNo}}.", "Summary: {{pick}}"] },
  {
    id: "rouge",
    label: "ROUGE-1",
    op: "overlap with reference",
    out: "P {{n.rouge.precision}}, R {{n.rouge.recall}}",
    lines: [
      "Reference: {{reference}}",
      "Shared words: {{t.shared}} = {{rouge.match}}",
      "Precision {{rouge.match}} / {{rouge.candLen}} = {{n.rouge.precision}}",
      "Recall {{rouge.match}} / {{rouge.refLen}} = {{n.rouge.recall}}",
      "F = {{n.rouge.f}}",
    ],
  },
];

// Packet on each arrow = the live values handed to the next box.
const PACKETS = ["text", "{{count}} sentences", "content words", "word counts", "scores", "kept sentence"];

// Per-step text of one sentence in the list panel (steps 0 to 3).
const cell = (at, v, i) => {
  if (at === 0) return v.doc[i];
  if (at === 1) return `${v.doc[i]} (${v.words[i]} words)`;
  if (at === 2) return v.t.kept[i];
  return v.on.rows[i].counted.map((c) => `${c.word} ×${c.n}`).join(", ");
};
const HEAD = ["Sentences", "Sentences and their word counts", "Content words kept", "Content words with their counts"];

/** See-it figure for 7.1.4: the worked document stage by stage, with the words, scores and overlap drawn beneath the flow. */
export default function See714({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const v = values;
  const panel = at <= 3 ? 0 : at <= 5 ? 1 : 2;
  const bars = v.on.rows.map((r, i) => ({
    label: `Sentence ${i + 1}`,
    value: r.score,
    text: `${r.sum} / ${r.n} = ${show(r.score)}`,
    mark: at >= 5 && i === v.best ? "chosen" : undefined,
  }));

  return (
    <div className="u714-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={values} animate={animate} label="Frequency summary of the worked document, seven stages" />
      {/* The sizer holds every panel in one cell, so the controls above and below never move. */}
      <div className="u714-panels">
        <div className="u714-panel" data-on={panel === 0 ? "" : undefined} aria-hidden={panel === 0 ? undefined : "true"}>
          <ul className="u714-list" role="list" aria-label={HEAD[Math.min(at, 3)]}>
            {v.doc.map((_, i) => (
              <li key={i} className="u714-item">
                <span className="u714-id">{`Sentence ${i + 1}`}</span>
                <span className="u714-words">{cell(Math.min(at, 3), v, i)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="u714-panel" data-on={panel === 1 ? "" : undefined} aria-hidden={panel === 1 ? undefined : "true"}>
          <ValueBars groups={[{ bars }]} max={Math.max(...v.scores)} label="Sentence scores" animate={animate} />
        </div>
        <div className="u714-panel" data-on={panel === 2 ? "" : undefined} aria-hidden={panel === 2 ? undefined : "true"}>
          <TokenMatch rows={v.match.rows} matches={v.match.matches} counts={v.match.counts} ratios={v.match.ratios} matchLabel="Shared words" label="Summary words against the reference" />
        </div>
      </div>
    </div>
  );
}
