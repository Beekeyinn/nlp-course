// 6.3.1 hallucination and 6.3.2 grounding figures. Numbers: js/core/rag.js groundedness (word-overlap toy) and genai.js tempSoftmax. Text and lists from the text files.
import { groundedness } from "../../../core/rag.js";
import { tempSoftmax } from "../../../core/genai.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { subject as hal } from "../text/u6-3-1.js";
import { subject as gro } from "../text/u6-3-2.js";
import { bar, chip, f2, f4 } from "../kit.js";

const H = hal.data;
const G = gro.data;

// illustrative next-token scores for the handbook question; the true fact is the least likely word
const WORDS = ["14", "10", "7"];
const LOGITS = [2.0, 0.6, 0.2];

/** Numbers the pages' text, pitfalls and exam checks quote. */
export function hallucinationFacts() {
  const g = groundedness(H.answer, H.chunks, H.threshold);
  return {
    g,
    supports: g.sentences.map((s) => s.support),
    fraction: g.fraction,
    flat: tempSoftmax(LOGITS, 2),
    base: tempSoftmax(LOGITS, 1),
  };
}

const KIND = [{ t: "supported", cls: "is-win" }, { t: "unsupported", cls: "is-miss" }];

export function hallucinationStates() {
  const f = hallucinationFacts();
  const { g } = f;
  const [ans, src] = [H.closedBook.answer, H.chunks[0].text];
  const tempBars = (T) => WORDS.map((w, i) => bar(`next word "${w}"`, tempSoftmax(LOGITS, T)[i], 1, { id: `w${i}` }));
  const sentRows = g.sentences.map((s, i) => ({
    label: s.sentence,
    bars: [bar("support", s.support, 1, { id: `s${i}`, text: `${f4(s.support)} ${s.supported ? `supported by ${s.chunk}` : "unsupported"}` })],
  }));
  return [
    {
      legend: [{ t: "answer", cls: "is-win" }, { t: "flagged", cls: "is-miss" }],
      rows: [
        { label: "The answer", chips: [chip(H.answer.split(". ").slice(-1)[0].replace(/\.?$/, "."), "answer", null, "is-win", "ans")] },
        { label: "The evidence", chips: H.chunks.map((c) => chip(c.text, c.id, null, "is-on", c.id)) },
        { chips: [chip("unsupported", "flagged", null, "is-miss", "flag")] },
      ],
    },
    {
      legend: [{ t: "source", cls: "is-on" }, { t: "intrinsic claim", cls: "is-miss" }, { t: "extrinsic claim", cls: "is-off" }],
      rows: [
        { label: "Source", chips: [chip(src, H.chunks[0].id, null, "is-on", "src")] },
        { label: "Intrinsic claim", chips: [chip("You have 14 days to request a review.", "the source says 10 working days", null, "is-miss", "intr")] },
        { label: "Extrinsic claim", chips: [chip(g.sentences.at(-1).sentence, "the source says nothing about a fee", null, "is-off", "extr")] },
      ],
    },
    {
      legend: [{ t: "illustrative probabilities", cls: "is-on" }],
      rows: [
        { label: "Next word, temperature 1 (the true fact is 10)", bars: tempBars(1) },
        { label: "Temperature 2: flatter bars", bars: tempBars(2) },
      ],
      note: "The scores are illustrative, not from a real model.",
    },
    {
      legend: [{ t: "closed book", cls: "is-miss" }, { t: "grounded", cls: "is-win" }],
      rows: [
        { label: `Closed book. ${H.closedBook.question}`, chips: [chip(ans, "no source", null, "is-miss", "cb")] },
        { label: "Grounded", chips: [chip(H.grounded.answer, "10 working days, cites C17", null, "is-win", "gr")] },
      ],
    },
    {
      legend: KIND,
      rows: [
        ...sentRows,
        { chips: [chip(`${g.supportedCount} of ${g.scoredCount} supported`, `threshold ${f2(g.threshold)}: fraction ${f4(g.fraction)}`, null, "is-on", "frac")] },
      ],
      note: "The third sentence scores 0, so it is flagged.",
    },
    {
      legend: [{ t: "cheap", cls: "is-win" }, { t: "costly", cls: "is-miss" }],
      rows: [
        {
          label: "Four detectors, from first filter to last word",
          chips: [chip("citation check", "step 1", null, "is-win", "d1"), chip("answer agreement", "step 2", null, "is-win", "d2"), chip("entailment model", "step 3", null, "is-miss", "d3"), chip("human review", "step 4", null, "is-miss", "d4")],
        },
        { chips: [chip("word overlap", "a first filter only", null, "is-off", "ov")] },
      ],
    },
    {
      legend: [{ t: "layer", hue: "ctx" }],
      rows: [
        {
          label: "Layers that stop an unsupported claim, outermost first",
          chips: ["retrieval", "instructions", "decoding limits", "tools", "verification", "human review"].map((t, i) => chip(t, `layer ${i + 1}`, "ctx", "is-on", `l${i}`)),
        },
      ],
    },
    {
      legend: [{ t: "unchecked output", cls: "is-miss" }, { t: "after a check", cls: "is-win" }],
      rows: [
        { label: "What the model can produce", chips: ["invented information", "unsupported claims", "fabricated references"].map((t, i) => chip(t, "output", null, "is-miss", `o${i}`)) },
        { label: "Passing a check before use", chips: [chip("check gate", "check", null, "is-win", "gate"), chip("decision", "use", null, "is-on", "dec")] },
      ],
    },
  ];
}

export const hallucinationFigure = rowsFigure(() => hallucinationStates());

const SENT = [
  { t: "You have 10 working days to request a review.", sub: "cites [C17]", cls: "is-win" },
  { t: "The request needs a written rationale.", sub: "cites [C08]", cls: "is-win" },
  { t: "A fee of 500 rupees applies.", sub: "no source: flagged", cls: "is-miss" },
];
const MARKED = [["pass", "is-win"], ["pass", "is-win"], ["fail: the fee sentence has no citation", "is-miss"], ["not triggered: no sources conflict", "is-off"], ["fail: it guessed instead of abstaining", "is-miss"]];

export function groundingStates() {
  return [
    {
      legend: [{ t: "tied to a source", cls: "is-win" }, { t: "no source", cls: "is-miss" }],
      rows: [
        { label: "Answer sentences and their sources", chips: SENT.map((s, i) => chip(s.t, s.sub, null, s.cls, `s${i}`)) },
        { chips: [chip("source cards", "C17 and C08 can be opened by the user", null, "is-on", "prov")] },
      ],
    },
    {
      legend: [{ t: "pass", cls: "is-win" }, { t: "fail", cls: "is-miss" }, { t: "not triggered", cls: "is-off" }],
      rows: [
        { label: "The five checks, marked on one example answer", table: { caption: "Grounding checklist", head: ["check", "example answer"], rows: G.checklist.map((q, i) => [q, MARKED[i][0]]) } },
      ],
      note: "The example is the answer with the invented fee sentence.",
    },
    {
      legend: [{ t: "cites the evidence", cls: "is-win" }, { t: "abstains", cls: "is-on" }],
      rows: [
        { label: "Answerable: citations attached", chips: [chip("You have 10 working days to request a review. [C17; C08]", "answer", null, "is-win", "a1")] },
        { label: "Unanswerable: nothing relevant retrieved", chips: [chip("The context is insufficient to answer this.", "abstains", null, "is-on", "a2")] },
      ],
    },
    {
      legend: [{ t: "task", hue: "query" }, { t: "knowledge store", hue: "ctx" }],
      rows: [
        { label: "Knowledge-intensive tasks", chips: ["open-domain question answering", "fact checking", "policy or manual lookup", "legal and medical reference", "customer support"].map((t, i) => chip(t, "task", "query", null, `k${i}`)) },
        { label: "They draw on", chips: [chip("external knowledge store", "store", "ctx", "is-win", "store")] },
      ],
    },
    {
      rows: [{ table: { caption: "Failure modes and their symptoms", head: ["failure", "symptom"], rows: G.failures.map((x) => [x.failure, x.symptom]) } }],
    },
    {
      legend: [{ t: "first", cls: "is-win" }, { t: "later", cls: "is-off" }],
      rows: [
        {
          label: "Debug in this order",
          chips: ["inspect the retrieved chunks", "is the source in the corpus and index?", "check filters and permissions", "measure retrieval recall", "read the final prompt", "only then tune the model"].map((t, i) => chip(t, `step ${i + 1}`, null, i === 0 ? "is-win" : "is-on", `d${i}`)),
        },
      ],
    },
    {
      legend: [{ t: "tool", hue: "ctx" }, { t: "needs approval", cls: "is-miss" }],
      rows: [
        { label: "The model asks, the application runs the tool", chips: [chip("search", "returns documents", "ctx", null, "t1"), chip("database query", "returns a record", "ctx", null, "t2"), chip("calculator", "returns the arithmetic", "ctx", null, "t3")] },
        { label: "Irreversible step", chips: [chip("send an email", "a person approves first", null, "is-miss", "t4")] },
      ],
    },
  ];
}

export const groundingFigure = rowsFigure(() => groundingStates());
