// 1.4.2 figures, Step data and facts: BIO strip and simplified Lesk, computed live by js/core/wsd.js on the text file's data.
import { porterStem } from "../../../core/preprocessing.js";
import { bioEntities, contextWords, lesk } from "../../../core/wsd.js";
import { h } from "../../../ui/dom.js";
import { toggleButton } from "../../../ui/forms.js";
import { fmt } from "../../../ui/format.js";
import { subject } from "../text/u1-4-2.js";
import { ENT_LEGEND, entHue } from "./hues.js";
import { chipEl, rowsFigure } from "./rows.js";

const D = subject.data;
const [APPLE, SUNDAR] = D.bio.examples;
const SENSES = D.lesk.senses;
const STOP = D.lesk.stopWords;
const WSD_SENTENCES = ["I deposited money in the bank.", "The fisherman sat on the bank of the river."];
const int = (x) => fmt(x, 0);
const stem = (w) => porterStem(w).stem;
const senseName = (id) => (SENSES.some((s) => s.id === id) ? `Sense ${SENSES.findIndex((s) => s.id === id) + 1}` : "No sense");
const glossOf = (id) => SENSES.find((s) => s.id === id)?.gloss ?? "none, every overlap is 0"; // null id (no overlap) must not throw

// Lesk outcome as words: the senses sharing a non-zero top score (a tie is not a win), or none when every overlap is 0.
function outcome(r) {
  const top = Math.max(0, ...Object.values(r.scores));
  const tied = r.tie ? SENSES.filter((s) => r.scores[s.id] === top) : [];
  return {
    top,
    tied,
    label: r.tie ? `tie: ${tied.map((s) => senseName(s.id)).join(" and ")}` : r.chosen ? senseName(r.chosen) : "none",
    sentence: r.tie
      ? `${tied.map((s) => senseName(s.id)).join(" and ")} tie at ${int(top)}, so overlap alone cannot choose.`
      : r.chosen
        ? `${senseName(r.chosen)} wins, ${int(top)} against ${int(Math.min(...Object.values(r.scores)))}.`
        : "Every overlap is 0, so Lesk cannot choose.",
  };
}

// entity runs as bracket groups over a row of token chips
const groups = (a) => a.entities.map((e) => ({ start: e.start, end: e.end, type: e.type }));
const bio = (ex) => bioEntities(ex.tokens, ex.tags);
const ctxOf = (ex) => contextWords(ex.sentence, ex.target, STOP);
const run = (ex, opts) => lesk(ctxOf(ex), SENSES, opts);

/** Everything beat text, pitfalls and exam answers quote. */
export function nerFacts() {
  const [dep, river] = D.lesk.examples;
  const a = bio(APPLE);
  const s = bio(SUNDAR);
  return {
    apple: { n: APPLE.tokens.length, ...a, nonO: APPLE.tokens.length - a.counts.O },
    sundar: { n: SUNDAR.tokens.length, ...s },
    dep: { context: ctxOf(dep), plain: run(dep), stemmed: run(dep, { stem }) },
    river: { context: ctxOf(river), plain: run(river) },
  };
}

// Lesk numbers count up and the words shared with the context light up (after the view is attached)
function lightUp(root, m) {
  root.querySelectorAll(".u1-ov").forEach((el) => m.tween(el, 0, Number(el.dataset.n), { fmt: int }));
  root.querySelectorAll(".chip.is-win").forEach((c, k) => m.animate(c, [{ opacity: 0.35, transform: "scale(0.88)" }], { dur: 320, ease: "--ease-out", delay: 120 + m.stagger(k, 500) }));
}

// one Lesk example drawn as DOM: context chips, one row per sense with matched gloss words marked, score printed
function leskView(ex, stemmed) {
  const opts = stemmed ? { stem } : {};
  const ctx = ctxOf(ex);
  const r = lesk(ctx, SENSES, opts);
  const keys = new Set(ctx.map(opts.stem ?? ((w) => w)));
  return h(
    "div",
    { class: "u1-lesk" },
    h("p", { class: "u1-rl" }, `Context words: ${ex.sentence}`),
    h("div", { class: "u1-chips" }, ...ctx.map((w) => chipEl({ t: w, cls: SENSES.some((s) => r.overlap[s.id].includes(w)) ? "is-win" : "is-on" }))),
    ...SENSES.map((s) =>
      h(
        "div",
        { class: "u1-row" },
        h("p", { class: "u1-rl" }, `${senseName(s.id)}: ${s.gloss}. Overlap `, h("span", { class: "u1-ov", "data-n": r.scores[s.id] }, int(r.scores[s.id])), r.tie && r.scores[s.id] === outcome(r).top ? ", tied" : r.chosen === s.id ? ", chosen" : ""),
        h("div", { class: "u1-chips" }, ...s.content.map((w) => chipEl({ t: w, cls: keys.has((opts.stem ?? ((x) => x))(w)) ? "is-win" : "is-off" }))),
      ),
    ),
  );
}

const LESK_LEGEND = [{ t: "word shared with the context", cls: "is-win" }, { t: "no overlap", cls: "is-off" }];

function lesk1(ex, ctx, info) {
  const el = leskView(ex, false);
  info.later(() => lightUp(el, ctx.motion));
  return el;
}

function leskToggle(ex, ctx, info) {
  const host = h("div");
  const paint = (stemmed, animate) => {
    host.replaceChildren(leskView(ex, stemmed), h("p", { class: "u1-note" }, stemmed ? "Word forms match: deposited and deposits share the stem deposit." : "Exact match only."));
    if (animate) lightUp(host, ctx.motion); // attached: the press that got here is the student's
  };
  paint(false, false);
  info?.later(() => lightUp(host, ctx.motion));
  const btn = toggleButton("Match word forms", (on) => paint(on, true), { pressed: false });
  return h("div", {}, btn.el, host);
}

export function nerStates() {
  const f = nerFacts();
  const a = f.apple;
  const inEnt = (i) => a.entities.find((e) => i >= e.start && i < e.end);
  const [dep] = D.lesk.examples;
  const verdict = (s) => run({ sentence: s, target: "bank" });
  const bioChips = () => APPLE.tokens.map((t, i) => ({ t, sub: APPLE.tags[i], hue: inEnt(i) && entHue(inEnt(i).type), cls: APPLE.tags[i] === "O" ? "is-off" : APPLE.tags[i].startsWith("B") ? "is-new" : "is-on" }));
  return [
    {
      legend: ENT_LEGEND,
      rows: [
        { label: "Entities in the sentence", groups: groups(a), chips: APPLE.tokens.map((t, i) => ({ t, sub: inEnt(i)?.type ?? "", hue: inEnt(i) && entHue(inEnt(i).type), cls: inEnt(i) ? "is-win" : "is-on" })) },
        { label: "Entity types", chips: D.bio.tagTypes.map((t) => ({ t, hue: entHue(t), cls: "is-on" })) },
      ],
      note: "Each entity is underlined with its type.",
    },
    {
      legend: ENT_LEGEND,
      rows: [
        { label: "Tag meanings", chips: [{ t: "B-PER", sub: "first word of a person", hue: "per", cls: "is-new" }, { t: "I-PER", sub: "later word of the same person", hue: "per", cls: "is-on" }, { t: "O", sub: "outside any entity", cls: "is-off" }] },
        { label: "A two-word name", fx: "tag", groups: [{ start: 0, end: 2, type: "PER" }], chips: [{ t: "Steve", sub: "B-PER", hue: "per", cls: "is-new" }, { t: "Jobs", sub: "I-PER", hue: "per", cls: "is-on" }] },
      ],
    },
    {
      legend: ENT_LEGEND,
      rows: [
        { label: `Tokens and tags (${int(a.n)} tokens)`, fx: "tag", groups: groups(a), chips: bioChips() },
        { label: "Counts", chips: [{ t: `${int(a.counts.B)}`, sub: "B tags", cls: "is-win" }, { t: `${int(a.counts.I)}`, sub: "I tags", cls: "is-on" }, { t: `${int(a.counts.O)}`, sub: "O tags", cls: "is-off" }] },
        { label: `Entities (${int(a.entities.length)})`, chips: a.entities.map((e) => ({ t: e.text, sub: e.type, hue: entHue(e.type), cls: "is-win" })) },
      ],
      note: `${int(a.entities.length)} entities, one per B tag.`,
    },
    {
      rows: [
        { label: "Rule-based", chips: ["patterns", "name lists"].map((t) => ({ t, cls: "is-on" })) },
        { label: "Machine learning", chips: [{ t: "CRF over BIO tags", cls: "is-on" }] },
        { label: "Deep learning", chips: ["BiLSTM", "Transformer"].map((t) => ({ t, sub: "tagger", cls: "is-on" })) },
        { label: "Pretrained tools still err", chips: [{ t: "Musk: organization", sub: "NLTK", cls: "is-miss" }, { t: "SpaceX: person", sub: "spaCy", cls: "is-miss" }] },
      ],
    },
    {
      rows: WSD_SENTENCES.map((s) => {
        const r = verdict(s);
        const o = outcome(r);
        return { label: s, chips: [{ t: "bank", sub: r.tie ? o.label : `${senseName(r.chosen)}: ${glossOf(r.chosen)}`, cls: r.chosen && !r.tie ? "is-win" : "is-miss" }] };
      }),
      note: "Each sentence points to one sense of bank.",
    },
    {
      legend: LESK_LEGEND,
      rows: [{ el: (ctx, info) => lesk1(dep, ctx, info) }],
      note: `Overlap counts: ${SENSES.map((s) => `${senseName(s.id)} ${int(f.dep.plain.scores[s.id])}`).join(", ")}.`,
    },
    {
      legend: LESK_LEGEND,
      rows: [{ el: (ctx, info) => leskToggle(dep, ctx, info) }],
      note: `Exact match scores ${SENSES.map((s) => int(f.dep.plain.scores[s.id])).join(" and ")}; matching word forms scores ${SENSES.map((s) => int(f.dep.stemmed.scores[s.id])).join(" and ")}.`,
    },
  ];
}

export const nerFigure = rowsFigure(() => nerStates());

/** Step part: count BIO tags on the Apple sentence, then run Lesk on the exam sentence. */
export function nerSteps() {
  const f = nerFacts();
  const a = f.apple;
  const [, river] = D.lesk.examples;
  const r = run(river);
  const ctx = ctxOf(river);
  const won = outcome(r);
  const strip = (cls = "is-on") => ({ label: "Tokens", chips: APPLE.tokens.map((t, i) => ({ t, id: `t${i}`, cls })) }); // same ids as the tag step: the tags land on these chips
  const entOf = (i) => a.entities.find((e) => i >= e.start && i < e.end);
  const overlapRow = (s) => ({ label: `${senseName(s.id)}: ${s.gloss}`, chips: s.content.map((w) => ({ t: w, cls: r.overlap[s.id].includes(w) ? "is-win" : "is-off" })) });
  const [s1, s2] = SENSES;
  return [
    { label: "NER: tokens", caption: `The sentence has ${int(a.n)} tokens.`, latex: String.raw`n=${a.n}`, values: { tokens: int(a.n) }, highlight: "tokens", rows: [strip()] },
    {
      label: "NER: tag every token",
      caption: `B starts an entity, I continues it, O is outside: ${int(a.counts.B)} B, ${int(a.counts.I)} I, ${int(a.counts.O)} O.`,
      latex: String.raw`\text{B-X starts, I-X continues, O is outside}`,
      values: { B: int(a.counts.B), I: int(a.counts.I), O: int(a.counts.O) },
      highlight: "B",
      legend: ENT_LEGEND,
      rows: [{ label: "Tokens and tags", fx: "tag", groups: groups(a), chips: APPLE.tokens.map((t, i) => ({ t, id: `t${i}`, sub: APPLE.tags[i], hue: entOf(i) && entHue(entOf(i).type), cls: APPLE.tags[i] === "O" ? "is-off" : APPLE.tags[i].startsWith("B") ? "is-new" : "is-on" })) }],
    },
    {
      label: "NER: count the B tags",
      caption: `Count the B tags: ${int(a.counts.B)} entities, not the ${int(a.nonO)} tokens that are not O.`,
      latex: String.raw`\#\text{entities}=\#B=${a.counts.B}`,
      values: { entities: int(a.entities.length), "tokens not O": int(a.nonO) },
      highlight: "entities",
      legend: ENT_LEGEND,
      rows: [{ label: "Entities", chips: a.entities.map((e) => ({ t: e.text, sub: e.type, hue: entHue(e.type), cls: "is-win" })) }],
    },
    {
      label: "WSD: context words",
      caption: `${river.sentence} Remove stop words and the target ${river.target}: ${ctx.join(", ")}.`,
      latex: String.raw`\text{context}=\{${ctx.map((w) => String.raw`\text{${w}}`).join(",")}\}`, // upright words, not italic maths symbols
      values: { "context words": int(ctx.length) },
      highlight: "context words",
      rows: [{ label: "Context words", chips: ctx.map((t) => ({ t, cls: "is-on" })) }],
    },
    {
      label: "WSD: overlap with sense 1",
      caption: `${senseName(s1.id)} shares ${r.overlap[s1.id].join(" and ") || "nothing"} with the context: overlap ${int(r.scores[s1.id])}.`,
      latex: String.raw`|\text{context}\cap\text{gloss}_1|=${r.scores[s1.id]}`,
      values: { "overlap 1": int(r.scores[s1.id]) },
      highlight: "overlap 1",
      rows: [overlapRow(s1)],
    },
    {
      label: "WSD: overlap with sense 2",
      caption: `${senseName(s2.id)} shares ${r.overlap[s2.id].join(" and ") || "nothing"} with the context: overlap ${int(r.scores[s2.id])}.`,
      latex: String.raw`|\text{context}\cap\text{gloss}_2|=${r.scores[s2.id]}`,
      values: { "overlap 1": int(r.scores[s1.id]), "overlap 2": int(r.scores[s2.id]) },
      highlight: "overlap 2",
      rows: [overlapRow(s1), overlapRow(s2)],
    },
    {
      label: "WSD: choose the larger",
      caption: won.sentence,
      latex: String.raw`\hat s=\arg\max_s|\text{context}\cap\text{gloss}(s)|`,
      values: { chosen: won.label },
      highlight: "chosen",
      rows: [{ label: r.tie ? "Tied senses" : "Chosen sense", chips: r.tie ? won.tied.map((s) => ({ t: s.gloss, sub: senseName(s.id), cls: "is-miss" })) : [{ t: r.chosen ? glossOf(r.chosen) : "none", sub: r.chosen ? senseName(r.chosen) : "", cls: r.chosen ? "is-win" : "is-miss" }] }],
    },
  ];
}
