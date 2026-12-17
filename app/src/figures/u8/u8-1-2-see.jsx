import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import TokenMatch from "../u7/token-match.jsx";
import ValueBars from "../u7/value-bars.jsx";
import { WORD } from "../../subjects/u8-shared.js";
import "./u8-1-2-intuition.css";

const LAST = 6;
const item = (name, value) => ({ name, value });

// op = what the box does; out = its live result; lines = the stage's values in its dialog.
const STAGES = [
  { id: "tok", label: "Tokenise", op: "lower-case, split", out: "|cand| {{wk.c}}, r {{wk.r}}", lines: ["Candidate: {{t.wk.cand}} (|cand| = {{wk.c}}).", "Reference: {{t.wk.ref}} (r = {{wk.r}})."] },
  { id: "grams", label: "N-grams", op: "list the n-grams", out: "{{wk.p1.total}} and {{wk.p2.total}} n-grams", lines: ["Unigrams: {{t.wk.g1}}.", "Bigrams: {{t.wk.g2}}."] },
  { id: "clip", label: "Clip", op: "keep clipped matches", out: "{{wk.p1.clipped}} and {{wk.p2.clipped}} kept", lines: ["Unigrams matched: {{t.wk.m1}}.", "Bigrams matched: {{t.wk.m2}}."] },
  {
    id: "prec",
    label: "Precision",
    op: "divide",
    out: "{{n.wk.p1.p}}, {{n.wk.p2.p}}",
    lines: ["P1 = {{wk.p1.clipped}} / {{wk.p1.total}} = {{n.wk.p1.p}}", "P2 = {{wk.p2.clipped}} / {{wk.p2.total}} = {{f.wk.p2.p}}"],
  },
  { id: "geo", label: "Geometric mean", op: "combine the orders", out: "{{f.wk.geo}}", lines: ["√({{n.wk.p1.p}} × {{f.wk.p2.p}}) = {{f.wk.geo}}"] },
  { id: "bp", label: "Brevity penalty", op: "compare lengths", out: "BP {{f.wk.bp}}", lines: ["|cand| = {{wk.c}}, r = {{wk.r}}", "BP = e^(1 - {{wk.r}}/{{wk.c}}) = {{f.wk.bp}}"] },
  { id: "bleu", label: "BLEU-2", op: "BP × mean", out: "{{f.wk.bleu}}", lines: ["{{f.wk.bp}} × {{f.wk.geo}} = {{f.wk.bleu}}"] },
];

// Packet on each arrow = the live values handed to the next box.
const PACKETS = ["token lists", "{{wk.p1.total}} + {{wk.p2.total}} n-grams", "{{wk.p1.clipped}} + {{wk.p2.clipped}} matches", "P1, P2", "mean {{f.wk.geo}}", "BP {{f.wk.bp}}"];

// Candidate over reference for one order, from the bound pairs.
function Overlap({ n, values, ratios }) {
  const { wk } = values;
  const top = wk.grams.cand[n - 1];
  const bottom = wk.grams.ref[n - 1];
  const o = n === 1 ? wk.p1 : wk.p2;
  return (
    <TokenMatch
      rows={[
        { role: "candidate", tokens: top },
        { role: "reference", tokens: bottom },
      ]}
      matches={n === 1 ? wk.pairs1 : wk.pairs2}
      counts={{ matched: o.clipped, top: top.length, bottom: bottom.length }}
      n={n}
      matchLabel="Clipped matches"
      ratios={ratios ? [{ label: `P${n}`, value: `${o.clipped}/${o.total} = ${values.n.wk[n === 1 ? "p1" : "p2"].p}` }] : []}
      label={n === 1 ? "Single words, candidate against reference" : "Word pairs, candidate against reference"}
    />
  );
}

function Lists({ rows, label }) {
  return (
    <ul className="u812-list" role="list" aria-label={label}>
      {rows.map(([id, text]) => (
        <li key={id} className="u812-item">
          <span className="u812-id">{id}</span>
          <span className="u812-words">{text}</span>
        </li>
      ))}
    </ul>
  );
}

// One panel per step. Each is static, so the shared cell height never changes.
function panels(v) {
  const { wk, n, f } = v;
  const bars = [
    { label: "P1", value: wk.p1.p, text: n.wk.p1.p },
    { label: "P2", value: wk.p2.p, text: n.wk.p2.p },
    { label: "Geometric mean", value: wk.geo, text: f.wk.geo, mark: "mean" },
  ];
  return [
    <Lists key="tok" label="Candidate and reference words" rows={[[`Candidate (|cand| = ${wk.c})`, v.t.wk.cand], [`Reference (r = ${wk.r})`, v.t.wk.ref]]} />,
    <Lists key="grams" label="Candidate n-grams" rows={[[`Unigrams (${wk.p1.total})`, v.t.wk.g1], [`Bigrams (${wk.p2.total})`, v.t.wk.g2]]} />,
    <div key="clip" className="u812-pair">
      <Overlap n={1} values={v} />
      <Overlap n={2} values={v} />
    </div>,
    <div key="prec" className="u812-pair">
      <Overlap n={1} values={v} ratios />
      <Overlap n={2} values={v} ratios />
    </div>,
    <ValueBars key="geo" groups={[{ bars }]} max={1} label="Precisions and their geometric mean" />,
    <StepData key="bp" label="Brevity penalty inputs and result" input={[item("|cand|", wk.c), item("r", wk.r)]} output={[item("BP", wk.bp)]} />,
    <StepData key="bleu" label="BLEU-2 inputs and result" input={[item("BP", wk.bp), item("Geometric mean", wk.geo)]} output={[item("BLEU-2", wk.bleu)]} />,
  ];
}

/** See-it figure for 8.1.2: the worked pair through seven stages, with the matches and values drawn beneath the flow. */
export default function See812({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const list = panels(values);
  return (
    <div className="u812-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={values} animate={animate} label={`BLEU-2 of the worked pair, ${WORD[STAGES.length]} stages`} />
      {/* One cell holds every panel, so the controls above and below never move. */}
      <div className="u812-panels">
        {list.map((p, i) => (
          <div key={i} className="u812-panel" data-on={i === at ? "" : undefined} aria-hidden={i === at ? undefined : "true"}>
            {p}
          </div>
        ))}
      </div>
    </div>
  );
}
