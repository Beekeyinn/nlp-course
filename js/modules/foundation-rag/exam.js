// Exam-style problem cards: editable givens, live answer key, reveal-next-step checkers. Maths from js/core.
import { loraParams } from "../../core/lm.js";
import { chunkCount, dcgTerms, deadlineCheck, denseRetrieval, idealRels, mrr, rankOf, relevantIn } from "../../core/rag.js";
import { h } from "../../ui/dom.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { controls, numField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { int } from "./kit.js";
import { problems } from "./problems.js";

const f4 = (x) => fmt(x, 4);
// Every exam editor is bounded: an out-of-range entry shows a written error and the results keep the last valid value.
const BIG = 1e6;
const num = (label, value, onInput, opts = {}) => numField(label, value, onInput, { step: "any", min: -BIG, max: BIG, ...opts }).el;
// One input per list entry; set(newList) replaces the list.
const listFields = (label, list, set, opts) => list.map((v, i) => num(`${label}${i + 1}`, v, (x) => set(list.map((y, j) => (j === i ? x : y))), opts));
const sum = (a) => a.reduce((x, y) => x + y, 0);

// Each kind: editors(g, change), restate(g), steps(g, partIndex, problem) -> [thunk -> html | {text, tex}].
const KINDS = {
  rank: {
    editors: (g, change) => [controls(...listFields("Score of chunk ", g.scores, (scores) => change({ scores })))],
    restate: (g) => ({ "given chunk ids": g.ids.join(", "), "given scores": g.scores }),
    steps: (g) => [
      () => `Sort the scores from largest to smallest: ${g.scores.map((s, i) => [s, g.ids[i]]).sort((a, b) => b[0] - a[0]).map(([s, id]) => `${id} ${fmt(s, 2)}`).join(", ")}.`,
      () => `Ranks in the order ${g.ids.join(", ")}: ${fmtVec(rankOf(g.scores), 0)}. The answer cites the top chunks, C17 and C08.`,
    ],
  },
  vec: {
    editors: (g, change) => ["a", "b", "c"].map((k) => controls(...listFields(`${k} component `, g[k], (v) => change({ [k]: v })))),
    restate: (g) => ({ "given a": g.a, "given b": g.b, "given c": g.c }),
    steps: (g, part) => {
      const dp = (x, y) => sum(x.map((v, i) => v * y[i]));
      const nm = (x) => Math.sqrt(dp(x, x));
      return part === 0
        ? [() => `a·b = ${g.a.map((v, i) => `${fmt(v, 2)}×${fmt(g.b[i], 2)}`).join(" + ")} = ${f4(dp(g.a, g.b))}.`, () => `a·c = ${g.a.map((v, i) => `${fmt(v, 2)}×${fmt(g.c[i], 2)}`).join(" + ")} = ${f4(dp(g.a, g.c))}. A positive dot product means the texts point the same way.`]
        : [() => `Lengths: |a| = ${f4(nm(g.a))}, |b| = ${f4(nm(g.b))}, |c| = ${f4(nm(g.c))}.`, () => `cos(a, b) = ${f4(dp(g.a, g.b))} ÷ (${f4(nm(g.a))} × ${f4(nm(g.b))}) = ${f4(dp(g.a, g.b) / (nm(g.a) * nm(g.b)))}; cos(a, c) = ${f4(dp(g.a, g.c) / (nm(g.a) * nm(g.c)))}. The review and grade texts are closest.`];
    },
  },
  lora: {
    editors: (g, change) => [controls(num("d (rows)", g.d, (d) => change({ d: Math.max(1, Math.round(d)) }), { min: 1 }), num("k (columns)", g.k, (k) => change({ k: Math.max(1, Math.round(k)) }), { min: 1 }), num("rank r", g.r, (r) => change({ r: Math.max(1, Math.round(r)) }), { min: 1 }))],
    restate: (g) => ({ "given d, k, r": [g.d, g.k, g.r] }),
    steps: (g) => [
      () => `Frozen matrix: d × k = ${int(g.d)} × ${int(g.k)} = ${int(g.d * g.k)}.`,
      () => `LoRA trains B (d × r) and A (r × k): d·r + r·k = ${int(g.d * g.r)} + ${int(g.r * g.k)} = ${int(loraParams(g.d, g.k, g.r))}.`,
      () => `Share = ${int(loraParams(g.d, g.k, g.r))} ÷ ${int(g.d * g.k)} = ${f4((100 * loraParams(g.d, g.k, g.r)) / (g.d * g.k))}%.`,
    ],
  },
  dense: {
    editors: (g, change) => [
      controls(...listFields("Query component ", g.q, (q) => change({ q }))),
      ...g.C.map((c, i) => controls(...listFields(`Chunk c${i + 1} component `, c, (v) => change({ C: g.C.map((x, j) => (j === i ? v : x)) })))),
    ],
    restate: (g) => ({ "given q": g.q, "given c₁, c₂, c₃": g.C }),
    steps: (g, part) => {
      const r = denseRetrieval(g.q, g.C, 2);
      return part === 0
        ? [() => `Dot products q·cᵢ = ${fmtVec(r.dots, 4)}.`, () => `Lengths |q| = ${f4(r.qNorm)}, |cᵢ| = ${fmtVec(r.norms, 4)}.`, () => `Cosines = dot ÷ (|q| |cᵢ|) = ${fmtVec(r.cosines, 4)}.`]
        : [() => `Largest cosines first: the top-2 are chunks ${r.top.map((i) => i + 1).join(" and ")}.`];
    },
  },
  chunks: {
    editors: (g, change) => [
      controls(num("Document length (words)", g.len, (len) => change({ len: Math.max(1, Math.round(len)) }), { min: 1 }), num("Chunk size", g.size, (size) => change({ size: Math.max(2, Math.round(size)) }), { min: 2 }), num("Overlap", g.overlap, (overlap) => change({ overlap: Math.max(0, Math.round(overlap)) }), { min: 0 }), ...(g.docs ? [num("Documents", g.docs, (docs) => change({ docs: Math.max(1, Math.round(docs)) }), { min: 1 })] : [])),
    ],
    restate: (g) => ({ "given length, size, overlap": [g.len, g.size, g.overlap], ...(g.docs ? { "given documents": String(g.docs) } : {}) }),
    steps: (g, part, p) => {
      const stride = g.size - Math.min(g.overlap, g.size - 1);
      const n = chunkCount(g.len, g.size, Math.min(g.overlap, g.size - 1));
      const one = [() => `Stride = size − overlap = ${g.size} − ${g.overlap} = ${stride}.`, () => `Chunks = 1 + ⌈(L − size) ÷ stride⌉ = 1 + ⌈${g.len - g.size} ÷ ${stride}⌉ = ${n}.`];
      if (p.parts[part].label.startsWith("stride")) return one.slice(0, 1);
      if (g.docs) return [...one, () => `${g.docs} documents × ${n} chunks = ${int(g.docs * n)} chunks to embed.`];
      return one.slice(1);
    },
  },
  agent: {
    editors: (g, change) => [controls(num("Released on (day)", g.release, (release) => change({ release })), num("Today (day)", g.today, (today) => change({ today })), num("Policy window (days)", g.window, (window) => change({ window })), num("Draft if days left ≤", g.threshold, (threshold) => change({ threshold })))],
    restate: (g) => ({ "given release, today, window, threshold": [g.release, g.today, g.window, g.threshold] }),
    steps: (g, part) => {
      const a = deadlineCheck(g);
      return part === 0
        ? [() => `Deadline = release + window = ${g.release} + ${g.window} = ${a.deadline}.`, () => `Days left = deadline − today = ${a.deadline} − ${g.today} = ${a.remaining}.`]
        : [() => (a.draft ? `${a.remaining} days left is within ${g.threshold}, so the agent drafts an email and waits for approval.` : a.open ? `${a.remaining} days left is more than ${g.threshold}, so no email is drafted.` : "The window has closed, so no email is drafted.")];
    },
  },
  metrics: {
    editors: (g, change) => [
      ...(g.rels ? [controls(...listFields("Relevance at rank ", g.rels, (rels) => change({ rels }), { min: 0, max: 3 })), controls(num("K", g.K, (K) => change({ K: Math.max(1, Math.min(g.rels.length, Math.round(K))) }), { min: 1, max: g.rels.length, step: 1 }), ...(g.total !== undefined ? [num("Relevant chunks that exist", g.total, (total) => change({ total: Math.max(0, Math.round(total)) }), { min: 0, max: 1000 })] : []))] : []),
      ...(g.ranks ? [controls(...listFields("Rank of first hit, query ", g.ranks, (ranks) => change({ ranks: ranks.map((r) => Math.max(0, Math.round(r))) }), { min: 0, max: 1000 }))] : []),
    ],
    restate: (g) => ({ ...(g.rels ? { "given relevance list": g.rels, "given K": String(g.K), "top-K relevance list": g.rels.slice(0, g.K), "relevant chunks in the top K": String(relevantIn(g.rels, g.K)) } : {}), ...(g.total !== undefined ? { "given relevant chunks that exist": String(g.total) } : {}), ...(g.ranks ? { "given first-hit ranks": g.ranks } : {}) }),
    steps: (g, part, p) => {
      const label = p.parts[part].label;
      if (label === "MRR") return [() => `Reciprocal ranks 1/rank = ${fmtVec(g.ranks.map((r) => (r > 0 ? 1 / r : 0)), 4)} (0 when nothing was found).`, () => `Average them: MRR = ${f4(mrr(g.ranks))}.`];
      if (label.startsWith("DCG")) {
        const t = dcgTerms(g.rels, g.K);
        const ti = dcgTerms(idealRels(g.rels), g.K);
        return [() => `Terms ($2^{rel}$ − 1) ÷ log₂(i + 1) = ${fmtVec(t.map((x) => x.term), 4)}, so DCG = ${f4(sum(t.map((x) => x.term)))}.`, () => `Ideal order ${fmtVec(idealRels(g.rels).slice(0, g.K), 0)} gives terms ${fmtVec(ti.map((x) => x.term), 4)}, so IDCG = ${f4(sum(ti.map((x) => x.term)))}.`, () => `nDCG = DCG ÷ IDCG = ${f4(sum(t.map((x) => x.term)) / sum(ti.map((x) => x.term)))}.`];
      }
      const hit = relevantIn(g.rels, g.K);
      return [() => `Relevant chunks in the top ${g.K}: ${hit}.`, () => `Recall = ${hit} ÷ ${g.total} = ${f4(hit / g.total)} (found ÷ exist). Precision = ${hit} ÷ ${g.K} = ${f4(hit / g.K)} (found ÷ returned).`];
    },
  },
  none: { editors: () => [], restate: () => ({}), steps: () => [] },
};

function modelAnswerPanel(env, parent, p) {
  const body = env.ctx.sections.collapsible(parent, "Model answer and marking scheme");
  p.modelAnswer.forEach((m) => {
    body.append(h("p", { html: `<strong>${m.part} (${m.marks} marks).</strong> ${m.text}` }));
    if (m.tex) env.ctx.katex.formula(body, m.tex, m.inWords);
    body.append(h("p", { class: "earn" }, `How marks are earned: ${m.earn}`));
  });
  body.append(h("p", {}, h("strong", {}, "Mistakes that lose marks")), h("ul", { class: "plain" }, ...p.mistakes.map((x) => h("li", {}, x))));
}

export function card(parent, env, p) {
  const { ctx } = env;
  const kind = KINDS[p.kind];
  const g = structuredClone(p.given);
  const fig = ctx.sections.visual(parent, "problem", { title: p.title });
  fig.parentElement.dataset.tag = p.tag; // tag = data only, heading shows title
  fig.parentElement.classList.add("problem");

  const dl = h("dl", { class: "st-values" });
  const checkers = h("div", { class: "checkers" });
  const restated = h("dl", { class: "st-values" });

  function mountCheckers() {
    const prev = [...checkers.querySelectorAll("input.ck-input")].map((i) => i.value);
    checkers.replaceChildren();
    p.parts.forEach((part, k) => ctx.sections.checker(checkers, { label: part.label, expected: () => part.answer(g), tol: 1e-3, steps: kind.steps(g, k, p) }));
    checkers.querySelectorAll("input.ck-input").forEach((i, k) => (i.value = prev[k] ?? ""));
  }
  function refresh() {
    renderValues(dl, Object.fromEntries(p.parts.map((part) => [part.label, part.answer(g)])));
    renderValues(restated, kind.restate(g));
    mountCheckers();
  }
  const change = (patch) => {
    Object.assign(g, patch);
    refresh();
  };

  fig.append(
    h("p", { class: "q-meta" }, h("span", { class: "marks" }, `${p.marks} marks`)),
    ...(p.prompt ? [h("p", { class: "q-text" }, p.prompt)] : []),
    h("p", { class: "q-text" }, p.ask),
    h("div", { class: "given" }, ...kind.editors(g, change)),
    restated,
  );
  // Collapsed by default so practising is not spoiled; the live key sits inside.
  if (p.parts.length) ctx.sections.answerKey(fig, { title: "Live answer key", hint: "Try the problem first, then open this." }).body.append(dl);
  fig.append(checkers);
  if (p.modelAnswer) modelAnswerPanel(env, fig, p);
  refresh();
}

export function buildExam(body, env) {
  const cards = problems.filter((p) => !p.id.startsWith("exam-"));
  const numeric = cards.filter((p) => p.type === "numeric" && !p.id.startsWith("var-") && !p.id.startsWith("deck-"));
  const more = cards.filter((p) => !numeric.includes(p));
  numeric.forEach((p) => card(body, env, p));
  const extra = env.ctx.sections.collapsible(body, `More practice: ${more.length} problems in the exam's style`);
  extra.parentElement.open = true;
  more.forEach((p) => card(extra, env, p));
}
