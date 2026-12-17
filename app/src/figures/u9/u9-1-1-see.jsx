import { StageFlow } from "../StageFlow.jsx";
import TallyList from "./tally-list.jsx";
import Rows from "./rows.jsx";
import "./u9-1-1-intuition.css";

const LAST = 5;

// op = what the box does (until its step is reached); out = its live result (plain text); lines = the values in its dialog.
const STAGES = [
  { id: "draft", label: "Draft", op: "write the summary", out: "{{cite.cited}} citations", lines: ["Case {{case.id}}: {{case.text}}", "Citations in the draft: {{cite.cited}}"] },
  {
    id: "review",
    label: "Review",
    op: "check each fact",
    out: "{{cite.found}} of {{cite.cited}} found",
    lines: ["Citations found: {{cite.found}} of {{cite.cited}}", "Missing: {{cite.cited}} − {{cite.found}} = {{cite.missing}}"],
  },
  {
    id: "scan",
    label: "Bias and data",
    op: "look for bias and private data",
    out: "{{case.biasFlags}} flags, {{case.sensitive}} private",
    lines: ["Bias flags: {{case.biasFlags}}", "Private data items: {{case.sensitive}}"],
  },
  {
    id: "disclose",
    label: "Disclosure",
    op: "state that AI helped",
    out: "AI use stated: {{t.disclosed}}",
    lines: ["AI use stated: {{t.disclosed}}", "Disclosure issues: {{case.undisclosed}}"],
  },
  {
    id: "decide",
    label: "Decide",
    op: "publish or send back",
    out: "{{open}} open issues",
    lines: ["{{cite.missing}} + {{case.biasFlags}} + {{case.sensitive}} + {{case.undisclosed}} = {{open}}", "Decision: {{t.decision}}"],
  },
  { id: "owner", label: "Owner", op: "name who answers", out: "{{t.owner}}", lines: ["Accountable: {{t.owner}}"] },
];

// Packet on each arrow = the live values handed to the next box.
const PACKETS = ["{{cite.cited}} citations", "{{cite.missing}} missing", "{{cite.missing}} open", "{{open}} open", "{{open}} open"];

const FOUND = { found: { word: "Found", style: "solid" }, missing: { word: "Not found", style: "dashed" } };
const UNCHECKED = { unchecked: { word: "Not checked", style: "dashed" } };

/** See-it figure for 9.1.1: the worked case through six stages, with the citations and the case tally drawn beneath the flow. */
export default function See911({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const v = values;
  const panel = at === 0 ? 0 : at === 1 ? 1 : 2;
  const on = (i) => (panel === i ? "" : undefined);
  const hide = (i) => (panel === i ? undefined : "true");
  // Rows of the case tally, each shown from its own stage on; hidden rows keep their space.
  const rows = [
    { at: 2, id: "Bias flags", words: v.n.case.biasFlags },
    { at: 2, id: "Private data items", words: v.n.case.sensitive },
    { at: 3, id: "AI use stated", words: `${v.t.disclosed}, ${v.n.case.undisclosed} disclosure issues` },
    { at: 4, id: "Open issues", words: `${v.n.cite.missing} + ${v.n.case.biasFlags} + ${v.n.case.sensitive} + ${v.n.case.undisclosed} = ${v.n.open}` },
    { at: 4, id: "Decision", words: v.t.decision },
    { at: 5, id: "Accountable", words: v.t.owner },
  ];

  return (
    <div className="u911-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={values} animate={animate} label="Review of an AI-written summary, six stages" />
      {/* The sizer holds every panel in one cell, so the controls above and below never move. */}
      <div className="u911-panels">
        <div className="u911-panel" data-on={on(0)} aria-hidden={hide(0)}>
          <TallyList
            label="Citations of the draft, not yet checked"
            hitLabel="Found"
            items={v.cites.map((c) => ({ text: c.text, verdict: "unchecked" }))}
            verdicts={UNCHECKED}
            counts={{ hit: 0, total: v.cite.cited }}
          />
        </div>
        <div className="u911-panel" data-on={on(1)} aria-hidden={hide(1)}>
          <TallyList
            label="Citations of the draft, each marked found or not found"
            hitLabel="Found"
            items={v.cites.map((c) => ({ text: c.text, verdict: c.found ? "found" : "missing" }))}
            verdicts={FOUND}
            counts={{ hit: v.cite.found, total: v.cite.cited }}
            ratio={{ label: "Share found", text: v.n.cite.share }}
          />
        </div>
        <div className="u911-panel" data-on={on(2)} aria-hidden={hide(2)}>
          <Rows label="Tally of the case so far" items={rows.map((r) => ({ id: r.id, words: r.words, wait: at < r.at }))} />
        </div>
      </div>
      <p className="u911-hint">The case is illustrative.</p>
    </div>
  );
}
