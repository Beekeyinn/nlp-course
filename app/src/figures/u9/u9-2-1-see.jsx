import { StageFlow } from "../StageFlow.jsx";
import ValueBars from "../u7/value-bars.jsx";
import TallyList from "./tally-list.jsx";
import Rows from "./rows.jsx";
import "./u9-2-1-intuition.css";

const LAST = 7;
const NOTE = {
  extrinsic: "The passage does not mention it.",
  intrinsic: "The passage says something different.",
};

// op = what the box does (until its step is reached); out = its live result; lines = the values in its dialog.
const STAGES = [
  { id: "question", label: "Question", op: "ask about a topic", out: "about {{topic}}", lines: ["Question: {{question}}"] },
  { id: "retrieve", label: "Retrieve", op: "find a passage", out: "{{sentences}} sentences", lines: (v) => v.passage.map((x, i) => `${i + 1}: ${x}`) },
  { id: "augment", label: "Augment", op: "add it to the prompt", out: "{{promptWords}} words", lines: ["Prompt: {{prompt}}", "Words in the prompt: {{promptWords}}"] },
  { id: "generate", label: "Generate", op: "write an answer", out: "{{answerWords}} words", lines: ["Answer: {{answer}}", "Words in the answer: {{answerWords}}"] },
  { id: "claims", label: "Claims", op: "split the answer", out: "{{total}} claims", lines: (v) => v.claims.map((x, i) => `Claim ${i + 1}: ${x}`) },
  { id: "check", label: "Check", op: "compare with the passage", out: "{{supported}} of {{total}} supported", lines: (v) => v.claims.map((x, i) => `Claim ${i + 1}: ${v.t.verdict[i]}`) },
  { id: "score", label: "Score", op: "supported over total", out: "{{n.faith}}, rate {{n.rate}}", lines: ["{{supported}} / {{total}} = {{n.faith}}", "1 - {{n.faith}} = {{n.rate}}"] },
  {
    id: "pipeline",
    label: "Pipeline",
    op: "stage by stage",
    out: "{{n.rag.chain}}",
    lines: ["Retrieval right: {{n.rag.retrieval}}", "Faithful given a good passage: {{n.rag.gen}}", "{{n.rag.retrieval}} × {{n.rag.gen}} = {{n.rag.chain}}", "Illustrative stage reliabilities."],
  },
];

// Packet on each arrow = the live values handed to the next box.
const PACKETS = ["question", "passage", "prompt", "answer", "claims", "verdicts", "whole pipeline"];

// One cell of the first panel: shown from its own step on; the row keeps its height before that.
const ROWS = [
  { id: "Question", from: 0, text: (v) => v.question },
  { id: "Passage", from: 1, text: (v) => v.passage.join(" ") },
  { id: "Prompt", from: 2, text: (v) => v.prompt },
  { id: "Answer", from: 3, text: (v) => v.answer },
];

/** See-it for 9.2.1: one retrieval answer checked claim by claim, then the pipeline view, with the texts and tallies drawn beneath the flow. */
export default function See921({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const v = values;
  const panel = at <= 3 ? 0 : at === 4 ? 1 : at === 5 ? 2 : at === 6 ? 3 : 4;
  const items = (notes) =>
    v.claims.map((text, i) => ({ text: `${i + 1}. ${text}`, verdict: v.flags[i] ? "yes" : "no", note: notes && !v.flags[i] && NOTE[v.kinds[i]] ? NOTE[v.kinds[i]] : undefined }));
  const counts = { hit: v.supported, total: v.total };
  const [ri, gi] = v.grid.start;
  const { bars } = v.stage[ri][gi];
  const on = (k) => ({ "data-on": panel === k ? "" : undefined, "aria-hidden": panel === k ? undefined : "true" });

  return (
    <div className="u921-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={values} animate={animate} label="One generated answer checked claim by claim, eight stages" />
      <p className="u921-hint">The question, passage and claims are an illustrative example.</p>
      {/* The sizer holds every panel in one cell, so the controls above and below never move. */}
      <div className="u921-panels">
        <div className="u921-panel" {...on(0)}>
          <Rows label="Text so far" items={ROWS.map((r) => ({ id: r.id, words: r.text(v), wait: at < r.from }))} />
        </div>
        <div className="u921-panel" {...on(1)}>
          <ol className="u921-claims" aria-label="The answer split into claims">
            {v.claims.map((text, i) => (
              <li key={i}>{text}</li>
            ))}
          </ol>
        </div>
        <div className="u921-panel" {...on(2)}>
          <TallyList label="Each claim checked against the passage" hitLabel="Supported" items={items(true)} verdicts={v.verdicts} counts={counts} />
        </div>
        <div className="u921-panel" {...on(3)}>
          <TallyList label="Faithfulness from the checked claims" hitLabel="Supported" items={items(false)} verdicts={v.verdicts} counts={counts} ratio={{ label: "Faithfulness", text: v.n.faith }} />
          <p className="u921-line">
            Hallucination rate: <code>{v.n.rate}</code>
          </p>
        </div>
        <div className="u921-panel" {...on(4)}>
          <ValueBars groups={[{ bars }]} max={1} label="Retrieval, generation and the faithful answer" animate={animate} />
        </div>
      </div>
    </div>
  );
}
