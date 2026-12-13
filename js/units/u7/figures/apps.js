// 7.1 figures: classification, QA, translation, summarisation, dialogue. One state per Theory beat; every number from compute.js or js/core.
// Example sentences marked "illustrative" are made up for the picture; the arithmetic on them is live.
import { softmax } from "../../../core/attention.js";
import { evalTokens } from "../../../core/evaluation.js";
import { s } from "../../../ui/dom.js";
import { scrollRegion } from "../../../ui/forms.js";
import { fmt } from "../../../ui/format.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { plain } from "../../u1/kit.js";
import { bestSpan, bleuOf, frequencyScores, jointGoalAccuracy, linearScore, majorityBaseline, rougeOf, sigmoid, slotAccuracy, tokenF1 } from "../compute.js";
import { subject as sent } from "../text/u7-1-1.js";
import { subject as qa } from "../text/u7-1-2.js";
import { subject as mt } from "../text/u7-1-3.js";
import { subject as sm } from "../text/u7-1-4.js";
import { subject as dl } from "../text/u7-1-5.js";

const c = (t, sub, cls = "is-on", more) => ({ t, sub, cls, ...more });
const int = (x) => fmt(x, 0);
const signed = (v, d = 1) => `${v < 0 ? "−" : "+"}${fmt(Math.abs(v), d)}`;

// ---- 7.1.1 text classification and sentiment ----

export function classFacts() {
  const words = Object.entries(sent.data.linear.weights);
  const { z, p } = linearScore(words.map(([, w]) => w), sent.data.linear.bias);
  return { words, z, p, ...sent.data.imbalance, base: majorityBaseline(sent.data.imbalance) };
}

/** "1.2 + 0.5 − 1.0" */
export const sumText = (words) => words.map(([, v], i) => (i ? `${v < 0 ? "−" : "+"} ${fmt(Math.abs(v), 1)}` : fmt(v, 1))).join(" ");

// sigmoid curve with the point (z, p); the curve draws, then the point lands
function sigmoidEl(ctx, info, z, p) {
  const [W, H, L, R, T, B] = [320, 170, 34, 14, 14, 30];
  const X = (v) => L + ((v + 4) / 8) * (W - L - R);
  const Y = (v) => H - B - v * (H - B - T);
  const curve = s("polyline", { class: "u7-curve", points: Array.from({ length: 41 }, (_, i) => `${X(-4 + i * 0.2).toFixed(1)},${Y(sigmoid(-4 + i * 0.2)).toFixed(1)}`).join(" ") });
  const point = s("circle", { class: "u7-pt", cx: X(z), cy: Y(p), r: 5 });
  const svg = s(
    "svg",
    { viewBox: `0 0 ${W} ${H}`, class: "u1-svg u7-svg", role: "img", "aria-label": `Sigmoid curve from z = −4 to 4. At z = ${fmt(z, 1)} the probability is ${fmt(p, 4)}.` },
    s("line", { class: "u7-axis", x1: L, x2: W - R, y1: Y(0), y2: Y(0) }),
    s("line", { class: "u7-axis", x1: X(0), x2: X(0), y1: Y(1), y2: Y(0) }),
    s("line", { class: "u7-guide", x1: X(z), x2: X(z), y1: Y(0), y2: Y(p) }),
    s("line", { class: "u7-guide", x1: L, x2: X(z), y1: Y(p), y2: Y(p) }),
    curve,
    point,
    ...[-4, 0, 4].map((v) => s("text", { class: "u7-tick", x: X(v), y: H - B + 16, "text-anchor": "middle" }, String(v))),
    s("text", { class: "u7-tick", x: L - 5, y: Y(0) + 4, "text-anchor": "end" }, "0"),
    s("text", { class: "u7-tick", x: L - 5, y: Y(1) + 4, "text-anchor": "end" }, "1"),
    s("text", { class: "u7-lab", x: X(z) + 8, y: Y(p) + 16 }, `σ(${fmt(z, 1)}) = ${fmt(p, 4)}`),
    s("text", { class: "u7-tick", x: W - R, y: H - 4, "text-anchor": "end" }, "z"),
  );
  svg.style.setProperty("--w", W);
  info.later(() => {
    ctx.motion.draw(curve, { dur: 560 });
    ctx.motion.animate(point, [{ opacity: 0, transform: "scale(0)" }], { dur: 300, ease: "--ease-out", delay: 480 });
  });
  return scrollRegion("Sigmoid curve", svg);
}

const BREAKS = [
  ["Negation", "The plot is not good", "positive", "negative"],
  ["Sarcasm", "Great, another delay", "positive", "negative"],
  ["Domain shift: film model, product review", "The battery lasts long", "negative", "positive"],
  ["Code-mixing: romanised Nepali", "Yo film ramro chha", "negative", "positive"],
];

export function classStates() {
  const f = classFacts();
  const chips = f.words.map(([t, v]) => c(t, signed(v), v < 0 ? "is-miss" : "is-win"));
  return [
    {
      rows: [
        { label: "One text in, one label out", chips: [c("great plot, but slow", "input text"), c("classifier", "model"), c(f.p >= 0.5 ? "positive" : "negative", "label", "is-win")] },
        { label: "The same idea with other label sets", chips: [c("sentiment", "positive, neutral, negative"), c("spam", "spam, not spam"), c("topic", "one of a fixed list"), c("language", "English, Nepali, ..."), c("intent", "what the user wants")] },
      ],
    },
    {
      rows: [
        { label: "Classical", chips: [c("bag of words or TF-IDF", "counts"), c("linear model or naive Bayes", "trained on labels"), c("label", "", "is-win")] },
        { label: "Neural", chips: [c("LSTM or GRU", "reads the sequence"), c("last state", "classified"), c("label", "", "is-win")] },
        { label: "Pretrained", chips: [c("fine-tune a transformer", "labelled examples"), c("or prompt a large model", "no training"), c("label", "", "is-win")] },
      ],
    },
    {
      legend: [{ t: "weight raises the score", cls: "is-win" }, { t: "weight lowers the score", cls: "is-miss" }],
      rows: [
        { label: `Weights of the words in the review (bias ${plain(sent.data.linear.bias)})`, chips },
        { label: "Add them up", chips: [c(`z = ${sumText(f.words)} = ${fmt(f.z, 1)}`, "linear score", "is-new")] },
        { el: (ctx, info) => sigmoidEl(ctx, info, f.z, f.p) },
        { label: "Squash to a probability", bars: [{ label: "P(positive)", value: f.p, max: 1, text: `σ(${fmt(f.z, 1)}) = ${fmt(f.p, 4)}` }] },
      ],
    },
    {
      rows: [
        { label: `${int(f.base.n)} reviews`, bars: [{ label: "positive", value: f.positive, max: f.base.n, text: int(f.positive) }, { label: "negative", value: f.negative, max: f.base.n, text: int(f.negative) }] },
        {
          label: "A model that always says positive",
          bars: [
            { label: "accuracy", value: f.base.accuracy, max: 1, text: `${int(f.positive)} / ${int(f.base.n)} = ${fmt(f.base.accuracy, 2)}` },
            { label: "recall of negative", value: f.base.negativeRecall, max: 1, text: `0 / ${int(f.negative)} = ${fmt(f.base.negativeRecall, 0)}` },
          ],
        },
      ],
      note: "Accuracy and recall of negative, computed on the same reviews.",
    },
    {
      legend: [{ t: "model label differs from the true label", cls: "is-miss" }],
      rows: BREAKS.map(([label, text, model, truth]) => ({ label, chips: [c(text, `model: ${model} · truth: ${truth}`, "is-miss")] })),
      note: "Illustrative sentences, each compared with its true label.",
    },
  ];
}

export const classFigure = rowsFigure(() => classStates());

// ---- 7.1.2 question answering ----

const PASSAGE = ["The", "mountain", "is", "8849", "metres", "high"];

export function qaFacts() {
  const { startScore, endScore } = qa.data.span;
  const starts = [0.1, 0.2, 0, startScore, 0.4, 0]; // illustrative, except the two printed in the text
  const ends = [0, 0.1, 0, 0.5, endScore, 0.3];
  const best = bestSpan(starts, ends);
  return { tokens: PASSAGE, starts, ends, best, span: PASSAGE.slice(best.i, best.j + 1).join(" "), ...qa.data.answerMatch, match: tokenF1(qa.data.answerMatch.pred, qa.data.answerMatch.gold) };
}

export function qaStates() {
  const f = qaFacts();
  const inSpan = (i) => i >= f.best.i && i <= f.best.j;
  const m = f.match;
  const gold = f.gold.split(/\s+/);
  const pred = f.pred.split(/\s+/);
  const has = (list, w) => list.map((x) => x.toLowerCase()).includes(w.toLowerCase());
  return [
    {
      legend: [{ t: "answer span", cls: "is-win" }, { t: "newly written answer", cls: "is-new" }],
      rows: [
        { label: "Extractive: the answer is a span of the passage", chips: PASSAGE.map((t, i) => c(t, "", inSpan(i) ? "is-win" : "is-on")) },
        { label: "Generative: the answer is written in new words", chips: [c(`It stands ${PASSAGE[3]} ${PASSAGE[4]} tall.`, "new sentence", "is-new")] },
        { label: "Open-domain: retrieve first", chips: [c("question"), c("retriever", "finds passages"), c("reader", "answers from them")] },
      ],
      note: "Question: how high is the mountain?",
    },
    {
      legend: [{ t: "highest start score", cls: "is-new" }, { t: "highest end score", cls: "is-sub" }],
      rows: [
        { label: "Start and end score of every token (illustrative, except the two in the text)", chips: PASSAGE.map((t, i) => c(t, `start ${fmt(f.starts[i], 1)} · end ${fmt(f.ends[i], 1)}`, i === f.best.i ? "is-new" : i === f.best.j ? "is-sub" : "is-on")) },
        { label: "Best legal span: start at or before end", chips: [c(f.span, `${fmt(f.starts[f.best.i], 1)} + ${fmt(f.ends[f.best.j], 1)} = ${fmt(f.best.score, 1)}`, "is-win")] },
      ],
    },
    {
      legend: [{ t: "word in both answers", cls: "is-win" }],
      rows: [
        { label: "Prediction", chips: pred.map((w) => c(w, "", has(gold, w) ? "is-win" : "is-off")) },
        { label: "Gold answer", chips: gold.map((w) => c(w, "", has(pred, w) ? "is-win" : "is-off")) },
        {
          label: "Score",
          bars: [
            { label: "precision", value: m.precision, max: 1, text: `${int(m.common)} / ${int(m.predLen)} = ${plain(m.precision)}` },
            { label: "recall", value: m.recall, max: 1, text: `${int(m.common)} / ${int(m.goldLen)} = ${plain(m.recall)}` },
            { label: "F1", value: m.f1, max: 1, text: fmt(m.f1, 4) },
            { label: "exact match", value: m.em, max: 1, text: m.em ? "1: same string" : "0: different strings" },
          ],
        },
      ],
    },
    {
      rows: [
        { label: "Retrieve, read, cite", chips: [c("question"), c("retriever", "3 passages"), c("reader", "writes the answer"), c("answer [1]", "with a citation", "is-win")] },
        { label: "No passage supports an answer", chips: [c("context has no answer", "", "is-off"), c("I do not know", "abstain", "is-win")] },
      ],
      note: "Retrieved passages feed the reader.",
    },
    {
      rows: [
        { label: "Multi-hop", chips: [c("needs several passages", "", "is-miss"), c("retrieve more than one", "safe behaviour", "is-win")] },
        { label: "Numeric", chips: [c("needs arithmetic", "", "is-miss"), c("compute with a tool, show the steps", "safe behaviour", "is-win")] },
        { label: "Outdated", chips: [c("fact changed since training", "", "is-miss"), c("retrieve fresh sources, show dates", "safe behaviour", "is-win")] },
        { label: "Unanswerable", chips: [c("no answer exists", "", "is-miss"), c("refuse: I do not know", "safe behaviour", "is-win")] },
      ],
    },
  ];
}

export const qaFigure = rowsFigure(() => qaStates());

// ---- 7.1.3 machine translation ----

const SRC = ["I", "love", "machine", "learning"];
const TGT = ["J'aime", "l'apprentissage", "automatique"];
const LOGITS = [[2.5, 2.5, 0, 0], [0, 0, 0.5, 3], [0, 0, 3, 0.5]]; // illustrative alignment scores, softmax per row

export function mtFacts() {
  const b = mt.data.bleu;
  const [b2, b4] = [2, 4].map((maxN) => bleuOf(b.candidate, b.reference, { maxN }));
  return { ...b, b2, b4, b4s: bleuOf(b.candidate, b.reference, { maxN: 4, smooth: "add1" }), weights: LOGITS.map(softmax) };
}

export function mtStates() {
  const f = mtFacts();
  const [o1, o2] = f.b2.orders;
  const ref = evalTokens(f.reference);
  const cand = f.candidate.split(/\s+/);
  return [
    {
      rows: [
        { label: "Source language: English", chips: SRC.map((t) => c(t, "", "is-on")) },
        { label: "Target: French, one word at a time", chips: TGT.map((t, i) => c(t, `word ${i + 1}`, "is-new")) },
      ],
      note: "The target is written one word at a time.",
    },
    {
      rows: [
        { label: "Four stages of machine translation", chips: [c("rules", "hand-written grammars"), c("statistical", "phrase tables from parallel text"), c("LSTM encoder-decoder", "neural"), c("transformer", "attention")] },
        { label: "Each step", chips: [c("less hand work"), c("more fluent output"), c("needs many parallel sentences", "", "is-miss")] },
      ],
    },
    {
      rows: [
        {
          el: (ctx) => {
            const host = document.createElement("div");
            ctx.plots.heatmap(host, f.weights, { rowLabels: TGT, colLabels: SRC, colorVar: "--c-attn", decimals: 2, caption: "Cross-attention weights: French words (rows) over English words (columns). Illustrative scores." });
            return host;
          },
        },
      ],
      note: "Rows are target words; columns are source words.",
    },
    {
      legend: [{ t: "word also in the reference", cls: "is-win" }],
      rows: [
        { label: "Candidate", chips: cand.map((w) => c(w, "", ref.includes(w.toLowerCase()) ? "is-win" : "is-off")) },
        { label: "Reference", chips: f.reference.split(/\s+/).map((w) => c(w, "", evalTokens(f.candidate).includes(w.toLowerCase()) ? "is-win" : "is-off")) },
        {
          label: "BLEU-2",
          bars: [
            { label: "P1", value: o1.p, max: 1, text: `${int(o1.clipped)} / ${int(o1.total)} = ${plain(o1.p)}` },
            { label: "P2", value: o2.p, max: 1, text: `${int(o2.clipped)} / ${int(o2.total)} = ${plain(o2.p)}` },
            { label: "brevity penalty", value: f.b2.bp, max: 1, text: `BP = ${plain(f.b2.bp)} (c = ${int(f.b2.c)}, r = ${int(f.b2.r)})` },
            { label: "BLEU-2", value: f.b2.bleu, max: 1, text: `√(${plain(o1.p)} × ${plain(o2.p)}) = ${fmt(f.b2.bleu, 4)}` },
          ],
        },
      ],
      note: `With four orders: BLEU-4 = ${fmt(f.b4.bleu, 4)}, P4 = ${plain(f.b4.orders[3].p)}. With add-1 smoothing: ${fmt(f.b4s.bleu, 4)}.`,
    },
    {
      rows: [
        { label: "Reordering", chips: [c("word-by-word copy is wrong", "", "is-miss"), c("model must reorder", "", "is-win")] },
        { label: "Ambiguity", chips: [c("bank: edge or lender", "", "is-miss"), c("context chooses the sense", "", "is-win")] },
        { label: "Low-resource", chips: [c("little parallel text", "", "is-miss"), c("check the content, not only fluency", "", "is-win")] },
        { label: "Omission or addition", chips: [c("words dropped or invented", "", "is-miss"), c("human review", "", "is-win")] },
      ],
    },
  ];
}

export const mtFigure = rowsFigure(() => mtStates());

// ---- 7.1.4 summarisation ----

const REF_SUMMARY = "Nepal is a land of tall mountains."; // illustrative human summary

export function summFacts() {
  const f = frequencyScores(sm.data.document, sm.data.stopWords);
  const pick = sm.data.document[f.best];
  return { ...f, pick, rouge: rougeOf(pick, REF_SUMMARY, 1), reference: REF_SUMMARY };
}

export function summStates() {
  const f = summFacts();
  const doc = sm.data.document;
  const refWords = evalTokens(f.reference);
  const pickWords = evalTokens(f.pick);
  const score = (i) => plain(f.scores[i]);
  return [
    {
      legend: [{ t: "copied from the source", cls: "is-win" }, { t: "newly written", cls: "is-new" }],
      rows: [
        { label: "Document", chips: doc.map((t, i) => c(`${i + 1}. ${t}`, "", i === f.best ? "is-win" : "is-on")) },
        { label: "Extractive summary: select sentences", chips: [c(f.pick, "copied from the document", "is-win")] },
        { label: "Abstractive summary: write new sentences", chips: [c("Nepal is known for its mountains.", "newly written", "is-new")] },
      ],
    },
    {
      legend: [{ t: "highest-scoring sentence", cls: "is-win" }],
      rows: [
        ...doc.map((_, i) => ({ label: `Sentence ${i + 1}, content words and their counts`, chips: f.content[i].map((w) => c(w, `×${int(f.counts.get(w))}`, i === f.best ? "is-win" : "is-on")) })),
        { label: "Score = mean count of the content words", bars: doc.map((_, i) => ({ label: `sentence ${i + 1}`, value: f.scores[i], max: Math.max(...f.scores), text: `${plain(f.scores[i])}${i === f.best ? " (kept)" : ""}`, id: `s${i}` })) },
      ],
    },
    {
      legend: [{ t: "supported by the source", cls: "is-win" }, { t: "not in the source", cls: "is-miss" }],
      rows: [
        { label: "Document goes in, summary is generated word by word", chips: [c("document"), c("encoder", "or an LLM"), c("decoder", "writes the summary")] },
        { label: "Check each statement of the summary against the source (example claims)", chips: [c("Nepal has tall mountains", "supported", "is-win"), c("It has twenty peaks over 8000 m", "not in the source", "is-miss")] },
      ],
    },
    {
      legend: [{ t: "word also in the other text", cls: "is-win" }],
      rows: [
        { label: "Summary", chips: f.pick.replace(/[.]/g, "").split(/\s+/).map((w) => c(w, "", refWords.includes(w.toLowerCase()) ? "is-win" : "is-off")) },
        { label: "Reference summary (illustrative)", chips: f.reference.replace(/[.]/g, "").split(/\s+/).map((w) => c(w, "", pickWords.includes(w.toLowerCase()) ? "is-win" : "is-off")) },
        {
          label: "ROUGE-1 overlap",
          bars: [
            { label: "recall", value: f.rouge.recall, max: 1, text: `${int(f.rouge.match)} / ${int(f.rouge.refTotal)} = ${plain(f.rouge.recall)}` },
            { label: "precision", value: f.rouge.precision, max: 1, text: `${int(f.rouge.match)} / ${int(f.rouge.candTotal)} = ${plain(f.rouge.precision)}` },
          ],
        },
      ],
      note: `ROUGE-1 counts shared words. The summary is sentence ${int(f.best + 1)}, which scored ${score(f.best)} above.`,
    },
  ];
}

export const summFigure = rowsFigure(() => summStates());

// ---- 7.1.5 dialogue systems ----

const SLOTS = ["price", "food", "area"];

export function dialogFacts() {
  const { slots, correctPerTurn } = dl.data.turns;
  return { slots, correctPerTurn, turns: correctPerTurn.length, slot: slotAccuracy(correctPerTurn, slots), joint: jointGoalAccuracy(correctPerTurn, slots), full: correctPerTurn.filter((x) => x === slots).length, right: correctPerTurn.reduce((a, b) => a + b, 0) };
}

export function dialogStates() {
  const f = dialogFacts();
  const names = Array.from({ length: f.slots }, (_, i) => SLOTS[i] ?? `slot ${i + 1}`);
  return [
    {
      rows: [
        { label: "Task-oriented: a narrow goal in a fixed domain", chips: [c("book a table", "goal"), c("slots to fill", "price, food, area")] },
        { label: "Open-domain: chat about anything", chips: [c("any topic"), c("no fixed goal")] },
        { label: "From keyword patterns to language models", chips: [c("ELIZA", "1966, matches patterns and reflects words"), c("LLM assistants", "tools and checks for tasks", "is-new")] },
      ],
    },
    {
      rows: [
        { label: "Find a cheap Nepali restaurant in the north", chips: [c("NLU", "intent find-restaurant; price cheap, food Nepali, area north"), c("state tracker", "keeps the slots so far"), c("policy", "chooses the next action"), c("NLG", "writes the reply", "is-win")] },
      ],
      note: "Four stages in a row. Each hands a different packet to the next.",
    },
    {
      rows: [
        {
          table: {
            caption: "Slots right on each turn (illustrative arrangement)",
            head: ["Turn", ...names, "all right?"],
            rows: f.correctPerTurn.map((k, t) => [`Turn ${t + 1}`, ...names.map((_, j) => (j < k ? "✓" : "✗")), k === f.slots ? "yes" : "no"]),
          },
        },
        {
          bars: [
            { label: "slot accuracy", value: f.slot, max: 1, text: `${int(f.right)} / ${int(f.turns * f.slots)} = ${plain(f.slot)}` },
            { label: "joint goal accuracy", value: f.joint, max: 1, text: `${int(f.full)} / ${int(f.turns)} = ${plain(f.joint)}` },
          ],
        },
      ],
    },
    {
      rows: [
        { label: "An LLM assistant", chips: [c("context window", "holds earlier turns"), c("language model", "writes the reply")] },
        { label: "Added around the model", chips: [c("retrieval", "for facts"), c("tools", "for actions"), c("guardrails", "for policy"), c("human handover", "for risky requests", "is-win")] },
      ],
    },
  ];
}

export const dialogFigure = rowsFigure(() => dialogStates());
