// Data-flow animation of the BLEU pipeline. Block order follows BLEU_Complete_Tutorial slides 3-9. Numbers come from js/core.
import { evalTokens } from "../../core/evaluation.js";
import { dfn, h, T } from "../../ui/dom.js";
import { controls } from "../../ui/forms.js";
import { fmt } from "../../ui/format.js";
import { exOf, refTokens, runBleu } from "./data.js";
import { syncedText } from "./fields.js";

const R = (s) => runBleu(exOf(s), s.smooth);
const sh = (...d) => `[${d.join(", ")}]`;
const B = (id, label, col, row, colorVar, math) => ({ id, label, x: col * 260, y: row * 200, w: 140, h: 64, colorVar, math }); // 260 pitch = 120-unit edges
const E = (from, to, shape, extra = {}) => ({ from, to, shape, ...extra });
const M = (tex, inWords, values) => ({ tex, inWords, values });
const pk = (edge, label, colorVar, shape) => ({ edge, label, colorVar, shape });
const perN = (r, key) => r.orders.map((o) => o[key]).join(", ");

function spec() {
  const boxes = [
    B("in", "Candidate + references", 0, 0, null, (s) => M(T`\htmlClass{c-cand}{\text{candidate}},\ \htmlClass{c-ref}{\text{reference}_1},\dots`, "plain text goes in: the system output and one or more trusted references.", { candidate: s.cand, "reference 1": s.ref1, "reference 2": s.ref2 || "none" })),
    B("tok", "Tokenize", 1, 0, null, (s) => M(T`c=|\text{candidate}|,\quad r=|\text{closest reference}|`, "lowercase the text and cut it into words; c and r are the word counts used later by the brevity penalty.", { "candidate tokens": evalTokens(s.cand).join(" "), c: String(R(s).c), r: String(R(s).r) })),
    B("cnt", "Count n-grams", 2, 0, null, (s) => M(T`L-n+1\ \text{n-grams of length }n`, "a text of L words has L − n + 1 runs of n words; every run is one n-gram.", { "candidate n-grams per n": perN(R(s), "total") })),
    B("clip", "Clip counts", 3, 0, "--c-match", (s) => M(T`\mathrm{Count}_{clip}(g)=\min\big(\htmlClass{c-cand}{\mathrm{Count}_{cand}(g)},\ \htmlClass{c-ref}{\max_{ref}\mathrm{Count}_{ref}(g)}\big)`, "credit a candidate n-gram only as many times as the reference contains it.", { "candidate per n": perN(R(s), "total"), "clipped per n": perN(R(s), "clipped") })),
    B("prec", "Precisions P_n", 3, 1, null, (s) => M(T`P_n=\dfrac{\sum_g \mathrm{Count}_{clip}(g)}{\sum_g \htmlClass{c-cand}{\mathrm{Count}_{cand}(g)}}`, "clipped matches divided by the candidate's n-gram count.", Object.fromEntries(R(s).orders.map((o) => [`P_${o.n}`, `${o.clipped} / ${o.total} = ${fmt(o.p)}`])))),
    B("gm", "Geometric mean", 2, 1, null, (s) => M(T`\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big),\quad w_n=\tfrac1N`, "multiply the precisions and take the N-th root. If any P_n is 0, so is the result.", { "w_n": R(s).weight, "Σ w_n log P_n": R(s).logMean, "geometric mean": R(s).geoMean })),
    B("out", "BLEU", 1, 1, null, (s) => M(T`\mathrm{BLEU}=\mathrm{BP}\cdot\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big)`, "the geometric mean of the precisions, shrunk by the brevity penalty.", { BP: R(s).bp, "geometric mean": R(s).geoMean, BLEU: R(s).bleu })),
    B("bp", "Brevity penalty", 0, 1, null, (s) => M(T`\mathrm{BP}=\begin{cases}1&c\ge r\\e^{1-r/c}&c<r\end{cases}`, "a candidate shorter than the reference is punished; a longer one is not rewarded.", { c: String(R(s).c), r: String(R(s).r), BP: R(s).bp })),
  ];
  const edges = [
    E("in", "tok", (s) => `${1 + refTokens(exOf(s).refs).length} texts`),
    E("tok", "cnt", (s) => `c = ${R(s).c}, r = ${R(s).r}`),
    E("cnt", "clip", (s) => `${s.N} count tables`),
    E("clip", "prec", (s) => sh(s.N, 2)),
    E("prec", "gm", (s) => sh(s.N)),
    E("gm", "out", () => sh(1)),
    E("tok", "bp", () => "c, r"),
    E("bp", "out", () => sh(1)),
  ];
  const steps = (s) => {
    const r = R(s);
    return [
      { caption: "The candidate and its reference enter as plain text.", active: ["in"], packets: [pk("in>tok", "candidate", "--c-cand"), pk("in>tok", "reference", "--c-ref")], values: { candidate: s.cand, "reference 1": s.ref1 } },
      { caption: `Both texts are cut into lowercase words: the candidate has c = ${r.c} words, the closest reference r = ${r.r}.`, active: ["tok"], packets: [pk("tok>cnt", "cand words", "--c-cand", sh(r.c)), pk("tok>cnt", "ref words", "--c-ref", sh(r.r))], values: { "candidate tokens": evalTokens(s.cand).join(" "), c: String(r.c), r: String(r.r) } },
      { caption: `Count every n-gram for n = 1 to ${s.N}. A text of L words has L − n + 1 of them.`, active: ["cnt"], packets: [pk("cnt>clip", "n-gram counts", null)], values: { "candidate n-grams per n": perN(r, "total") } },
      { caption: "Clip: a candidate n-gram earns credit only up to its largest count in a reference.", active: ["clip"], packets: [pk("clip>prec", "clipped", "--c-match")], values: { "candidate per n": perN(r, "total"), "clipped per n": perN(r, "clipped") } },
      { caption: "Divide the clipped counts by the candidate counts to get the precisions P_n.", active: ["prec"], packets: [pk("prec>gm", "P_n", null)], values: Object.fromEntries(r.orders.map((o) => [`P_${o.n}`, o.pUsed])) },
      { caption: "Take the geometric mean of the precisions. One zero makes the whole mean zero.", active: ["gm"], packets: [pk("gm>out", "mean", null)], values: { "Σ w_n log P_n": r.logMean, "geometric mean": r.geoMean } },
      { caption: `The lengths c = ${r.c} and r = ${r.r} set the brevity penalty: 1 unless the candidate is shorter.`, active: ["bp"], packets: [pk("tok>bp", "c, r", null)], values: { c: String(r.c), r: String(r.r), BP: r.bp } },
      { caption: "Multiply the brevity penalty by the geometric mean. That product is BLEU.", active: ["out"], packets: [pk("bp>out", "BP", null)], values: { BP: r.bp, "geometric mean": r.geoMean, BLEU: r.bleu } },
    ];
  };
  return { boxes, edges, steps };
}

/** st = BLEU lab store. The two text fields here stay in step with the lab's. */
export function buildFlow(body, env, st) {
  const fig = env.visual(body, "dataflow", {
    title: "The BLEU pipeline, end to end",
    caption: `A ${dfn("candidate")} and a ${dfn("reference")} become a score in eight moves. Select any box for its math and the numbers for the current texts. N and smoothing follow the lab above.`,
  });
  const ed = controls(syncedText("Candidate", st, "cand", env).el, syncedText("Reference 1", st, "ref1", env).el);
  const root = h("div");
  fig.append(ed, root);
  const df = env.ctx.dataflow.createDataFlow(root, { ...spec(), state: st.get() });
  const off = st.on((s) => df.update(s));
  env.track(() => {
    off();
    df.destroy();
  });
}
