import { useLayoutEffect, useMemo, useRef } from "react";
import { fmt } from "../../../../js/ui/format.js";
import { boxSize } from "../Flow.jsx";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import FamilyFlow from "./family-flow.jsx";

// Steps 1 to 6: FamilyFlow gpt (tokens, pos, attn, row, logits, soft). Steps 7 and 8: one generated word, own StageFlow.
const FAM_STEPS = 6;
const NONE = {}; // StageFlow values: every string here is final, no {{ }}.
// Ids lit per follow-on step. Edge ids match the edges below.
const ACTIVE = [["stack-pick", "pick"], ["pick-append", "append", "again"]];

// Size a box would get, to centre the boxes on one line.
const probe = (s) => boxSize({ label: s.label, op: s.op, out: s.out, lines: s.body?.lines, grid: s.body?.grid, width: s.width });

// Follow-on stages and edges for one generated word. fam = familyData("gpt", tokens); bestP = its largest probability.
function followOn(fam, bestP) {
  const { n, tokens, best, words } = fam;
  const dk = fam.X[0].length;
  const V = words.length;
  const grown = [...tokens, best];
  const stages = [
    {
      id: "ctx",
      label: "Tokens so far",
      at: 0,
      op: "left to right",
      out: `${n} tokens`,
      body: { grid: [tokens], gridLabel: "Tokens so far, left to right" },
      lines: [`The text so far is: ${tokens.join(" ")}.`],
    },
    {
      id: "stack",
      label: "Stack: steps 1 to 6",
      at: 0,
      op: "tokens in, probabilities out",
      out: `probabilities: 1×${V}`,
      lines: ["The six steps above run on these tokens and end in one probability per word."],
    },
    {
      id: "pick",
      label: "Highest-probability word",
      at: 0,
      op: "take the largest",
      out: best,
      body: { grid: [[best, bestP]], gridLabel: "Highest-probability word and its probability" },
      lines: [`${best} has the largest probability, ${fmt(bestP)}.`],
    },
    {
      id: "append",
      label: "Append to the tokens",
      at: 1,
      op: "tokens + word",
      out: `${n + 1} tokens`,
      body: { grid: [grown], hi: { col: n }, gridLabel: "Tokens after appending, left to right" },
      lines: [`${best} goes to the end: ${grown.join(" ")}.`],
    },
  ];
  // Centre the boxes on one line so the straight edges run level.
  const high = Math.max(...stages.map((s) => probe(s).h));
  const level = stages.map((s) => ({ ...s, y: (high - probe(s).h) / 2 }));
  const edges = [
    { id: "ctx-stack", source: "ctx", target: "stack", packet: `X: ${n}×${dk}` },
    { id: "stack-pick", source: "stack", target: "pick", packet: `probs: 1×${V}` },
    { id: "pick-append", source: "pick", target: "append", packet: best },
    { id: "again", source: "append", target: "ctx", route: "loop", packet: `X: ${n + 1}×${dk}` },
  ];
  // In and Out strip per follow-on step.
  const data = [
    {
      input: [{ name: "Probabilities", value: words.map((w, i) => `${w} ${fmt(fam.probs[i])}`).join(", ") }],
      output: [{ name: "Highest-probability word", value: best }],
    },
    {
      input: [{ name: "Tokens", value: tokens.join(" ") }, { name: "Word", value: best }],
      output: [{ name: "Tokens", value: grown.join(" ") }],
    },
  ];
  return { stages: level, edges, data };
}

/** See-it figure for 5.2.2: one toy GPT forward pass (FamilyFlow), then the pick-append-repeat loop for one word. */
export default function See522({ step = 0, values, animate = true }) {
  const fam = values.fam;
  const bestP = values.famBestP;
  const follow = useMemo(() => followOn(fam, bestP), [fam, bestP]);
  const root = useRef(null);
  const swapped = step >= FAM_STEPS;
  const was = useRef(swapped);
  // Swap unmounts the focused Flow box: focus falls to body and ArrowLeft/Right stop stepping. Take it back to the root.
  useLayoutEffect(() => {
    if (was.current === swapped) return;
    was.current = swapped;
    const a = document.activeElement;
    if (!a || a === document.body) root.current?.focus({ preventScroll: true });
  }, [swapped]);
  const at = Math.min(Math.max(step - FAM_STEPS, 0), ACTIVE.length - 1);
  const label = "One generated word: pick, append, run the stack again";
  return (
    <div ref={root} tabIndex={-1} className="fam-root">
      {swapped ? (
        <div className="fam">
          <StageFlow stages={follow.stages} edges={follow.edges} active={ACTIVE} step={at} values={NONE} animate={animate} label={label} />
          <StepData label={`${label}: data at this step`} {...follow.data[at]} />
        </div>
      ) : (
        <FamilyFlow kind="gpt" step={step} animate={animate} data={fam} label="GPT toy forward pass, hand-set numbers" />
      )}
    </div>
  );
}
