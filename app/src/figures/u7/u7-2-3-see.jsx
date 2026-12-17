import { StageFlow } from "../StageFlow.jsx";

// op = what the box does (until its step is reached); out = its live result (plain text: Flow sub is text only).
// lines = the box's maths for the dialog; {{x}} fills from bind().
const STAGES = [
  {
    id: "words",
    label: "Words",
    col: 0,
    row: 0,
    width: 190,
    op: "split on spaces",
    out: "{{sent.words}} words",
    lines: ["{{s.sentence}}", "Words: {{s.words}}", "Count: {{sent.words}}"],
  },
  {
    id: "points",
    label: "Code points",
    col: 1,
    row: 0,
    width: 190,
    op: "count every code point",
    out: "{{sent.codePoints}} code points",
    lines: [
      "{{sw.0.text}}: {{sw.0.codePoints}}, {{sw.1.text}}: {{sw.1.codePoints}}, {{sw.2.text}}: {{sw.2.codePoints}}, {{sw.3.text}}: {{sw.3.codePoints}}",
      "Letters and signs: {{devCodePoints}}",
      "Spaces: {{spaces}}",
      "Total: {{devCodePoints}} + {{spaces}} = {{sent.codePoints}}",
    ],
  },
  {
    id: "clusters",
    label: "Clusters",
    col: 2,
    row: 0,
    width: 190,
    op: "group into letters",
    out: "{{sent.clusters}} clusters",
    lines: [
      "{{sw.0.text}}: {{sw.0.clusters}}, {{sw.1.text}}: {{sw.1.clusters}}, {{sw.2.text}}: {{sw.2.clusters}}, {{sw.3.text}}: {{sw.3.clusters}}",
      "Letters: {{devClusters}}",
      "Spaces: {{spaces}}",
      "Total: {{devClusters}} + {{spaces}} = {{sent.clusters}}",
    ],
  },
  {
    id: "bytes",
    label: "UTF-8 bytes",
    col: 3,
    row: 0,
    width: 190,
    op: "bytes per code point",
    out: "{{sent.bytes}} bytes",
    lines: ["Devanagari: {{devCodePoints}} × {{bytesPer}} = {{devBytes}}", "Spaces: {{spaces}} bytes", "Total: {{devBytes}} + {{spaces}} = {{sent.bytes}}"],
  },
  {
    id: "english",
    label: "English-only tokens",
    col: 4,
    row: 0,
    width: 190,
    op: "merges from English",
    out: "{{tok.neEn}} tokens, fertility {{n.fert.neEn}}",
    lines: [
      "Toy tokenizer (illustrative), trained on English only, {{merges.bothMerges}} merges.",
      "Tokens: {{sent.bytes}} − {{spaces}} = {{tok.neEn}}",
      "Fertility: {{tok.neEn}} / {{sent.words}} = {{n.fert.neEn}}",
      "English sentence: {{tok.enEn}} / {{enWords}} = {{n.fert.enEn}}",
    ],
  },
  {
    id: "both",
    label: "Both-trained tokens",
    col: 4,
    row: 1,
    width: 190,
    op: "merges from both",
    out: "{{tok.neBoth}} tokens, fertility {{n.fert.neBoth}}",
    lines: [
      "Toy tokenizer (illustrative), trained on English and Nepali, {{merges.bothMerges}} merges.",
      "Tokens: {{tok.neBoth}}",
      "Fertility: {{tok.neBoth}} / {{sent.words}} = {{n.fert.neBoth}}",
      "English sentence: {{tok.enBoth}} / {{enWords}} = {{n.fert.enBoth}}",
    ],
  },
];

// Packet on each arrow = the live value handed on. The bytes feed both tokenizers.
const EDGES = [
  { id: "e0", source: "words", target: "points", packet: "{{sent.words}} words" },
  { id: "e1", source: "points", target: "clusters", packet: "{{sent.codePoints}} code points" },
  { id: "e2", source: "clusters", target: "bytes", packet: "{{sent.clusters}} clusters" },
  { id: "e3", source: "bytes", target: "english", packet: "{{sent.bytes}} bytes" },
  { id: "e4", source: "bytes", target: "both", packet: "{{sent.bytes}} bytes" },
];

// Box i and the arrow into it light at step i.
const ACTIVE = [["words"], ["e0", "points"], ["e1", "clusters"], ["e2", "bytes"], ["e3", "english"], ["e4", "both"]];

/** See-it figure for 7.2.3: one sentence counted four ways, then tokenized under two training sets. */
export default function See723({ step = 0, values, animate = true }) {
  return <StageFlow stages={STAGES} edges={EDGES} active={ACTIVE} step={step} values={values} animate={animate} label="A Nepali sentence counted as words, code points, clusters and bytes, then tokenized, six stages" />;
}
