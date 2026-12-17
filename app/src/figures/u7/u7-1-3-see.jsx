import { useMemo } from "react";
import { ngrams } from "../../../../js/core/ngram.js";
import { fmt } from "../../../../js/ui/format.js";
import { Matrix } from "../Matrix.jsx";
import { boxSize } from "../Flow.jsx";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import { heat } from "../heat.js";
import TokenMatch from "./token-match.jsx";
import "./u7-1-3-see.css";

// Steps: 0 encoder; 1-3 one decoder word each (the loop); 4 clip the matches; 5 BLEU-2.
const FIRST_WORD = 1;
const ACTIVE = [["enc"], ["e0", "dec"], ["again", "dec"], ["again", "dec"], ["e1", "match"], ["e2", "bleu"]];

const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
const item = (name, value) => ({ name, value });

// Weights written so far, one row per target word; purple weight = attention (fixed concept colour).
function Weights({ t, values }) {
  const { tokens, attention } = values;
  const rows = tokens.target.slice(0, t + 1).map((w, r) => ({
    label: w,
    cells: attention.weights[r].map(show),
    fills: attention.weights[r].map((x) => ({ concept: "c-w", mix: heat(x) })),
  }));
  return <Matrix caption="Cross-attention weights, illustrative scores" corner="Target word" columns={tokens.source} rows={rows} />;
}

// Candidate over reference for one order, from the bound pairs.
function Overlap({ n, values }) {
  const { tokens, bleu } = values;
  const one = (g) => (n === 1 ? g[0] : g);
  const top = ngrams(tokens.cand, n).map(one);
  const bottom = ngrams(tokens.ref, n).map(one);
  const o = n === 1 ? bleu.o1 : bleu.o2;
  return (
    <TokenMatch
      rows={[
        { role: "candidate", tokens: top },
        { role: "reference", tokens: bottom },
      ]}
      matches={n === 1 ? bleu.pairs1 : bleu.pairs2}
      counts={{ matched: o.clipped, top: top.length, bottom: bottom.length }}
      n={n}
      matchLabel="Clipped matches"
      ratios={[{ label: `P${n}`, value: `${o.clipped}/${o.total} = ${values.n.bleu[n === 1 ? "o1" : "o2"].p}` }]}
      label={n === 1 ? "Single words, candidate against reference" : "Word pairs, candidate against reference"}
    />
  );
}

// Panels of the data strip; every step shows one. All stay mounted in one grid cell so the height never changes.
const PANEL = (at) => (at === 0 ? 0 : at < ACTIVE.length - 2 ? 1 : at === ACTIVE.length - 2 ? 2 : 3);

function Data({ step, t, values }) {
  const { tokens } = values;
  const b = values.f.bleu; // text: whole numbers plain, others 4 dp
  const on = PANEL(step);
  const panel = (k) => ({ className: "u713s-panel", "data-on": on === k ? "" : undefined, "aria-hidden": on === k ? undefined : "true" });
  return (
    <div className="u713s-panels">
      <div {...panel(0)}>
        <ol className="u713s-chips" aria-label="Source words">
          {tokens.source.map((w) => (
            <li key={w} className="u713s-chip">
              {w}
            </li>
          ))}
        </ol>
      </div>
      <div {...panel(1)}>
        <div className="u713s-stack">
          <Weights t={t} values={values} />
          {/* Hidden copy with every row sets the height, so the rows added by each step do not move the controls. */}
          <div className="u713s-sizer" aria-hidden="true">
            <Weights t={tokens.target.length - 1} values={values} />
          </div>
        </div>
      </div>
      <div {...panel(2)}>
        <div className="u713s-pair">
          <Overlap n={1} values={values} />
          <Overlap n={2} values={values} />
        </div>
      </div>
      <div {...panel(3)}>
        <StepData
          label="BLEU-2 inputs and result"
          inLabel="In"
          outLabel="Out"
          input={[item("P1", b.o1.p), item("P2", b.o2.p), item("c", b.c), item("r", b.r)]}
          output={[item("BP", b.bp), item("BLEU-2", b.bleu2)]}
        />
      </div>
    </div>
  );
}

// Decoder box text for word t. The box grows with its text, so its height is fixed below at the tallest word.
const decOut = (v, t) => `word ${t + 1}: ${v.tokens.target[t]}`;
const decBody = (v, t) => [`writes ${v.tokens.target[t]}`, `weights ${v.m.weights[t]}`];
const decHeight = (v) =>
  Math.max(...v.tokens.target.map((_, t) => boxSize({ label: "Decoder", op: "write one word", out: decOut(v, t), lines: decBody(v, t) }).h));

/** See-it figure for 7.1.3: encoder, decoder loop with its cross-attention row per word, then clip the matches and score BLEU-2. */
export default function See713({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  const { tokens } = values;
  const t = Math.min(Math.max(at - FIRST_WORD, 0), tokens.target.length - 1); // word the decoder box shows
  const word = tokens.target[t];
  const decH = useMemo(() => decHeight(values), [values]);

  const stages = useMemo(
    () => [
      {
        id: "enc",
        label: "Encoder",
        at: 0,
        op: "read the source",
        out: "{{attention.nSource}} source words",
        title: "Encoder",
        lines: ["Source words: {{m.source}}.", "{{attention.nSource}} source words."],
        body: { lines: ["{{m.source}}"] },
      },
      {
        id: "dec",
        label: "Decoder",
        at: FIRST_WORD,
        op: "write one word",
        out: decOut(values, t),
        height: decH,
        title: "Decoder step",
        lines: [
          `Word ${t + 1} of ${tokens.target.length}: ${word}.`,
          `Illustrative scores: ${values.m.scores[t]}.`,
          `Softmax gives the weights: ${values.m.weights[t]}.`,
        ],
        body: { lines: decBody(values, t) },
      },
      {
        id: "match",
        label: "Clip matches",
        at: 4,
        op: "count shared words",
        out: "P1 {{n.bleu.o1.p}}, P2 {{n.bleu.o2.p}}",
        title: "Clipped matches",
        lines: ["{{bleu.o1.clipped}} of {{bleu.o1.total}} words match: P1 = {{n.bleu.o1.p}}.", "{{bleu.o2.clipped}} of {{bleu.o2.total}} word pairs match: P2 = {{n.bleu.o2.p}}."],
        body: { lines: ["{{bleu.o1.clipped}} of {{bleu.o1.total}} words", "{{bleu.o2.clipped}} of {{bleu.o2.total}} pairs"] },
      },
      {
        id: "bleu",
        label: "BLEU-2",
        at: 5,
        op: "geometric mean × BP",
        out: "{{f.bleu.bleu2}}",
        title: "BLEU-2",
        lines: ["c = {{bleu.c}}, r = {{bleu.r}}, so BP = {{n.bleu.bp}}.", "√({{n.bleu.o1.p}} × {{n.bleu.o2.p}}) = {{f.bleu.geo}}.", "BLEU-2 = {{n.bleu.bp}} × {{f.bleu.geo}} = {{f.bleu.bleu2}}."],
        body: { lines: ["BP {{n.bleu.bp}}", "BLEU-2 {{f.bleu.bleu2}}"] },
      },
    ],
    [t, word, decH, values],
  );
  const edges = useMemo(
    () => [
      { id: "e0", source: "enc", target: "dec", packet: "source vectors" },
      { id: "again", source: "dec", target: "dec", route: "loop", fromSide: "top", toSide: "top", packet: `${t} ${t === 1 ? "word" : "words"} so far` },
      { id: "e1", source: "dec", target: "match", packet: "a separate English pair" },
      { id: "e2", source: "match", target: "bleu", packet: "P1 {{n.bleu.o1.p}}, P2 {{n.bleu.o2.p}}" },
    ],
    [t],
  );

  return (
    <div className="u713s">
      <StageFlow
        label="Machine translation: encoder, decoder loop with cross-attention, then BLEU-2"
        stages={stages}
        edges={edges}
        step={at}
        values={values}
        active={ACTIVE}
        animate={animate}
      />
      <Data step={at} t={t} values={values} />
    </div>
  );
}
