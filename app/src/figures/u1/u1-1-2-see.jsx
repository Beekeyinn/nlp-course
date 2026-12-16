import { useMemo } from "react";
import { StageSee } from "./u1-stage.jsx";

// Cells in rows of two, the last row padded: the grid inside a box stays narrow and short.
const pairs = (cells) => Array.from({ length: Math.ceil(cells.length / 2) }, (_, i) => [cells[2 * i], cells[2 * i + 1] ?? ""]);

// Array order = tab order; stem and tag sit in one column. op shows until its step; out = live result.
// lines = the box's dialog (filled from values); body = the real lists, built from values.s in the component.
const STAGES = [
  { id: "raw", label: "Raw text", col: 0, row: 0, op: "one string", out: "{{chars}} characters", title: "Raw text", lines: ["{{s.sentence}}", "{{chars}} characters, spaces and full stop included."] },
  {
    id: "tok",
    label: "Tokenize",
    col: 1,
    row: 0,
    op: "cut into tokens",
    out: "{{tokens}} tokens",
    title: "Tokenize",
    lines: ["{{s.tokens}}", "{{words}} words + {{punct}} full stop = {{tokens}} tokens"],
  },
  { id: "stem", label: "Stem", col: 2, row: 0, op: "cut endings", out: "{{words}} stems", title: "Stem", lines: ["{{s.stemPairs}}", "Compare each stem with its word."] },
  { id: "tag", label: "Tag", col: 2, row: 1, op: "label each token", out: "{{tokens}} tags", title: "Tag", lines: ["{{s.tags}}"] },
  { id: "lemma", label: "Lemmatize", col: 3, row: 1, op: "look up base form", out: "{{words}} lemmas", title: "Lemmatize", lines: ["{{s.lemmaPairs}}", "Each word is looked up with its tag."] },
  {
    id: "out",
    label: "Normalised tokens",
    col: 4,
    row: 0,
    op: "keep content words",
    out: "{{kept}} words kept",
    title: "Normalised tokens",
    lines: ["Dropped: the full stop and the stop words {{s.stopFound}}.", "Kept: {{s.kept}}.", "Stems: {{s.stems}}.", "Lemmas: {{s.lemmas}}."],
  },
];

// Packet on each arrow = what travels along it.
const EDGES = [
  { id: "e0", source: "raw", target: "tok", packet: "{{chars}} characters" },
  { id: "e1", source: "tok", target: "stem", packet: "{{tokens}} tokens" },
  { id: "e2", source: "tok", target: "tag", packet: "{{tokens}} tokens" },
  { id: "e3", source: "tag", target: "lemma", packet: "{{tokens}} (token, tag)" },
  { id: "e4", source: "stem", target: "out", packet: "{{words}} stems" },
  { id: "e5", source: "lemma", target: "out", packet: "{{words}} lemmas" },
];

// Box i and the arrow(s) into it light at step i; the last box takes both arrows.
const ACTIVE = [["raw"], ["e0", "tok"], ["e1", "stem"], ["e2", "tag"], ["e3", "lemma"], ["e4", "e5", "out"]];

/** See-it figure for 1.1.2: one sentence through six stages; each box holds the real list it was given and the list it produces. */
export default function See112({ step = 0, values, animate = true }) {
  const { s } = values;
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  const stages = useMemo(() => {
    const body = {
      raw: { lines: [s.sentence] },
      tok: { lines: [s.tokens] },
      stem: { grid: pairs(s.stemCells), gridLabel: "Word and stem" },
      tag: { grid: pairs(s.tagCells), gridLabel: "Token and tag" },
      lemma: { grid: pairs(s.lemmaCells), gridLabel: "Word and lemma" },
      out: { lines: [`Kept: ${s.kept}`, `Stems: ${s.stems}`, `Lemmas: ${s.lemmas}`] },
    };
    // Lists are long: raw, tokens and the result get a wider box so the text wraps in few lines.
    const wide = { raw: 220, tok: 260, out: 260 };
    return STAGES.map((st) => ({ ...st, body: body[st.id], width: wide[st.id] }));
  }, [s]);

  return (
    <StageSee
      label="The NLP pipeline, six stages, with the data in each box"
      stages={stages}
      edges={EDGES}
      step={at}
      values={values}
      active={ACTIVE}
      animate={animate}
    />
  );
}
