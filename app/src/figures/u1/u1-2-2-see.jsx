import { useMemo } from "react";
import { Matrix } from "../Matrix.jsx";
import { StageSee } from "./u1-stage.jsx";

// Steps 0-4 walk the first round; steps 5-8 run rounds 2-5 round the loop; step 9 replays the merges on a new word.
const FIRST_MERGE = 4;
const ENCODE = 9;

// Dialog maths per box; {{x}} fills from bind().
const LINES = {
  corpus: [String.raw`$C=\{(w_i,\,n_i)\}$`, "{{s.corpus}}", "{{distinctWords}} distinct words, {{wordTokens}} word tokens."],
  split: ["{{s.words.0}}: {{s.split.0}}", "{{s.words.1}}: {{s.split.1}}", "{{s.words.2}}: {{s.split.2}}", "{{s.words.3}}: {{s.split.3}}"],
  count: [
    String.raw`$\mathrm{count}(a,b)=\sum_w n_w\cdot\#(a,b\text{ in }w)$`,
    "{{s.pair.0}}: {{top.0}}",
    "{{s.pair.1}}: {{top.1}}",
    "{{s.pair.2}}: {{top.2}}",
    "{{s.pair.3}}: {{top.3}}",
    "{{s.pair.4}}: {{top.4}}",
    "{{pairTypes}} different pairs in all.",
  ],
  pick: [String.raw`$(a^{*},b^{*})=\arg\max\,\mathrm{count}(a,b)$`, "Picked: {{s.merge.0}}, {{mergeCounts.0}} times.", "{{tieCount}} pairs tie at {{tieTop}}: {{s.tied}}. The pair seen first wins."],
  merge: [
    "{{s.merge.0}} becomes {{s.mergeSymbol.0}}.",
    "{{s.words.2}}: {{s.after1.2}}",
    "{{s.words.3}}: {{s.after1.3}}",
    "Merges after {{mergeCount}} rounds: {{s.mergeList}}.",
    "Vocabulary: {{baseSymbols}} + {{mergeCount}} = {{vocab}}.",
  ],
  encode: [
    "{{s.newWord}} → {{s.replay.0}}",
    "after {{s.merge.0}}: {{s.replay.1}}",
    "after {{s.merge.1}}: {{s.replay.2}}",
    "after {{s.merge.2}}: {{s.replay.3}}",
    "after {{s.merge.3}}: {{s.replay.4}}",
    "after {{s.merge.4}}: {{s.replay.5}}",
  ],
};

const LOOP = ["count", "pick", "merge", "e2", "e3", "again"];
const ACTIVE = [["corpus"], ["e0", "split"], ["e1", "count"], ["e2", "pick"], ["e3", "merge"], LOOP, LOOP, LOOP, LOOP, ["e4", "encode"]];

/** The data table under the boxes: what the corpus (or the new word) looks like after every merge so far. */
function Table({ step, values, r }) {
  const { s, wordCounts, symbolsStart, symbolsByRound } = values;
  if (step === 0) {
    return <Matrix caption="Words and how often each appears" columns={s.words} rows={[{ label: "Count", cells: wordCounts.map(String) }]} corner="Row" />;
  }
  if (step === ENCODE) {
    const rows = s.replay.map((cells, j) => ({ label: j === 0 ? `${s.newWord}, split` : `After ${s.merge[j - 1]}`, cells: [cells] }));
    return <Matrix caption={`${s.newWord} after each merge`} columns={["Pieces"]} rows={rows} highlight={{ row: rows.length - 1, col: 0 }} corner="Stage" />;
  }
  const merged = step >= FIRST_MERGE ? r + 1 : 0;
  const rows = [{ label: "Split", cells: [...s.split, String(symbolsStart)] }];
  for (let j = 0; j < merged; j += 1) rows.push({ label: `Merge ${j + 1}: ${s.merge[j]}`, cells: [...s.after[j], String(symbolsByRound[j])] });
  return (
    <Matrix
      caption="The corpus after each merge"
      columns={[...s.words, "Symbols in corpus"]}
      rows={rows}
      highlight={{ row: rows.length - 1, col: s.words.length }}
      corner="Stage"
    />
  );
}

/** See-it figure for 1.2.2: count, pick and merge repeat round a loop; the table keeps the corpus after every merge. */
export default function See122({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  const r = Math.min(Math.max(at - FIRST_MERGE, 0), values.mergeCount - 1); // round the loop boxes show
  const { s, mergeCounts, symbolsByRound, pairTypesByRound, mergeCount } = values;

  const stages = useMemo(
    () => [
      {
        id: "corpus",
        label: "Corpus",
        op: "word ×count",
        out: "{{distinctWords}} words",
        col: 0,
        title: "Corpus",
        lines: LINES.corpus,
        body: { grid: s.words.map((w, i) => [w, `×${values.wordCounts[i]}`]), gridLabel: "Words and counts" },
      },
      { id: "split", label: "Split", op: "letters + </w>", out: "{{symbolsStart}} symbols", col: 1, title: "Split with an end marker", lines: LINES.split, body: { lines: s.split } },
      {
        id: "count",
        label: "Count pairs",
        op: "pair ×count",
        out: `top ${mergeCounts[r]}`,
        col: 2,
        at: 2,
        title: "Count the pairs",
        lines: LINES.count,
        body: { lines: [...s.roundTop[r], `${pairTypesByRound[r]} pairs in all`] },
      },
      {
        id: "pick",
        label: "Pick best",
        op: "highest count",
        out: s.merge[r],
        col: 3,
        at: 3,
        title: "Pick the most frequent",
        lines: LINES.pick,
        body: { lines: [`${s.merge[r]}, ${mergeCounts[r]} times`, ...(r === 0 ? [`${values.tieCount} tie at ${values.tieTop}`] : [])] },
      },
      {
        id: "merge",
        label: "Merge",
        op: "a, b → ab",
        out: `${symbolsByRound[r]} symbols`,
        col: 4,
        at: 4,
        title: "Merge everywhere",
        lines: LINES.merge,
        body: { lines: [`${s.merge[r]} → ${s.mergeSymbol[r]}`, `${symbolsByRound[r]} symbols left`] },
      },
      {
        id: "encode",
        label: "Encode",
        op: "replay merges",
        out: "{{encodedCount}} tokens",
        col: 5,
        at: ENCODE,
        title: "Encode a new word",
        lines: LINES.encode,
        body: { lines: [s.newWord, s.encoded] },
      },
    ],
    [s, values.wordCounts, values.tieCount, values.tieTop, mergeCounts, symbolsByRound, pairTypesByRound, r],
  );
  const edges = useMemo(
    () => [
      { id: "e0", source: "corpus", target: "split", packet: "{{distinctWords}} words" },
      { id: "e1", source: "split", target: "count", packet: "{{symbolsStart}} symbols" },
      { id: "e2", source: "count", target: "pick", packet: `${pairTypesByRound[r]} pairs` },
      { id: "e3", source: "pick", target: "merge", packet: `${s.merge[r]} ×${mergeCounts[r]}` },
      { id: "e4", source: "merge", target: "encode", packet: `${mergeCount} merge rules` },
      { id: "again", source: "merge", target: "count", route: "loop", fromSide: "top", toSide: "top", packet: `${symbolsByRound[r]} symbols, count again` },
    ],
    [s.merge, mergeCounts, symbolsByRound, pairTypesByRound, mergeCount, r],
  );
  const groups = useMemo(() => [{ id: "repeat", label: `repeat ${mergeCount} times`, nodeIds: ["count", "pick", "merge"] }], [mergeCount]);

  return (
    <StageSee
      label="Byte-pair encoding: count, pick and merge repeat in a loop, then the encoder"
      stages={stages}
      edges={edges}
      groups={groups}
      step={at}
      values={values}
      active={ACTIVE}
      animate={animate}
      data={<Table step={at} values={values} r={r} />}
    />
  );
}
