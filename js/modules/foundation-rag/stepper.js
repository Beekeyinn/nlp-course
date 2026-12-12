// Two step-throughs: dense retrieval by cosine (exam variant numbers) and nDCG on the metrics list. Numbers: js/core/rag.js.
import { dcgTerms, denseRetrieval, idealRels } from "../../core/rag.js";
import { T, h, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { controls, numField } from "../../ui/forms.js";
import { texRow } from "../../ui/katex.js";

const names = ["c₁", "c₂", "c₃"];
const sum = (a) => a.reduce((x, y) => x + y, 0);

function denseSteps(s) {
  const r = denseRetrieval(s.q, s.C, 2);
  const f = (x) => fmt(x, 4);
  return [
    { label: "1. Set up", caption: "One query vector and three chunk vectors, all with 2 numbers. Chunks that point the same way as the query are about the same thing.", latex: T`\q{q}=${texRow(s.q, 2)},\quad c_1=${texRow(s.C[0], 2)},\ c_2=${texRow(s.C[1], 2)},\ c_3=${texRow(s.C[2], 2)}`, values: { q: s.q, "c₁, c₂, c₃": s.C } },
    { label: "2. Dot products", caption: "Multiply matching entries and add. This is the numerator of cosine.", latex: T`\q{q}\cdot c_i=${texRow(r.dots, 4)}`, values: { "q·c": r.dots }, highlight: "q·c" },
    { label: "3. Lengths", caption: "The length of a vector is the square root of the sum of its squares. It goes in the denominator.", latex: T`\lVert \q{q}\rVert=${f(r.qNorm)},\quad \lVert c_i\rVert=${texRow(r.norms, 4)}`, values: { "|q|": r.qNorm, "|c|": r.norms }, highlight: "|c|" },
    { label: "4. Cosines", caption: "Divide each dot product by both lengths. 1 means the same direction, 0 means unrelated, below 0 means opposed.", latex: T`\cos(\q{q},c_i)=\dfrac{\q{q}\cdot c_i}{\lVert \q{q}\rVert\,\lVert c_i\rVert}=${texRow(r.cosines, 4)}`, values: { cosines: r.cosines }, highlight: "cosines" },
    { label: "5. Rank, keep top 2", caption: `The highest cosines win: ${r.top.map((i) => names[i]).join(" then ")}. These chunks go into the prompt.`, latex: T`\text{top-2}=\{${r.top.map((i) => names[i]).join(",\\;")}\}`, values: { "top-2 chunks": r.top.map((i) => `${names[i]} ${f(r.cosines[i])}`).join(", ") }, highlight: "top-2 chunks" },
  ];
}

function ndcgSteps(m) {
  const { rels, K } = m;
  const f = (x) => fmt(x, 4);
  const t = dcgTerms(rels, K);
  const ideal = idealRels(rels);
  const ti = dcgTerms(ideal, K);
  const dcg = sum(t.map((x) => x.term));
  const idcg = sum(ti.map((x) => x.term));
  const row = (a, d = 4) => texRow(a, d);
  return [
    { label: "1. Gains", caption: "A chunk's gain is 2^relevance − 1: a grade-3 chunk is worth 7, a grade-0 chunk 0. Better chunks count much more.", latex: T`\text{gain}_i=2^{rel_i}-1=${row(t.map((x) => x.gain), 0)}`, values: { "relevance": t.map((x) => x.rel), gains: t.map((x) => x.gain) }, highlight: "gains" },
    { label: "2. Discounts", caption: "Lower positions count less: divide by log₂(i + 1). Position 1 is not discounted.", latex: T`\log_2(i+1)=${row(t.map((x) => x.discount), 4)}`, values: { discounts: t.map((x) => x.discount) } },
    { label: "3. DCG", caption: "Add gain ÷ discount over the top K.", latex: T`\mathrm{DCG}@${K}=\sum_{i=1}^{${K}}\dfrac{2^{rel_i}-1}{\log_2(i+1)}=${row(t.map((x) => x.term), 4)}\;\Rightarrow\;${f(dcg)}`, values: { "DCG": dcg }, highlight: "DCG" },
    { label: "4. Ideal order", caption: "Sort the same results from best to worst. That is the best this list could have been.", latex: T`\text{ideal}=${row(ideal.slice(0, K), 0)}`, values: { "ideal relevance": ideal.slice(0, K) } },
    { label: "5. IDCG", caption: "Compute DCG on the ideal order.", latex: T`\mathrm{IDCG}@${K}=${row(ti.map((x) => x.term), 4)}\;\Rightarrow\;${f(idcg)}`, values: { IDCG: idcg }, highlight: "IDCG" },
    { label: "6. nDCG", caption: idcg > 0 ? "Divide: 1 means the list is already in the best order." : "No relevant result in the list, so the ideal score is 0 and nDCG is not defined.", latex: idcg > 0 ? T`\mathrm{nDCG}@${K}=\dfrac{\mathrm{DCG}}{\mathrm{IDCG}}=\dfrac{${f(dcg)}}{${f(idcg)}}=${f(dcg / idcg)}` : T`\mathrm{IDCG}=0`, values: { nDCG: idcg > 0 ? dcg / idcg : "not defined" }, highlight: "nDCG" },
  ];
}

export function buildStepper(body, env, metrics) {
  const { ctx } = env;
  const st = store({ q: [1, 1], C: [[2, 1], [0, 3], [-1, 1]] });
  const fig1 = env.visual(body, "stepper-dense", { title: "Dense retrieval by hand", caption: "Edit the vectors, then press Step. Exam variant: q = [1, 1]." });
  const set = (path, v) => {
    const s = st.get();
    const q = s.q.slice();
    const C = s.C.map((c) => c.slice());
    if (path[0] === "q") q[path[1]] = v;
    else C[path[0]][path[1]] = v;
    st.set({ q, C });
  };
  const fields = [
    ["q", 0, "Query x"], ["q", 1, "Query y"],
    ...[0, 1, 2].flatMap((i) => [[i, 0, `${names[i]} x`], [i, 1, `${names[i]} y`]]),
  ].map(([a, b, label]) => {
    const get = (s) => (a === "q" ? s.q[b] : s.C[a][b]);
    const f = numField(label, get(st.get()), (v) => set(a === "q" ? ["q", b] : [a, b], v), { step: 0.5, min: -100, max: 100 });
    env.track(st.on((s) => f.sync(get(s))));
    return f.el;
  });
  const rootA = h("div");
  fig1.append(controls(...fields), rootA);
  const dense = ctx.stepper.createStepper(rootA, denseSteps(st.get()));
  env.track(st.on((s) => dense.setSteps(denseSteps(s), { keepIndex: true })));
  env.track(() => dense.destroy());

  const fig2 = env.visual(body, "stepper-ndcg", { title: "nDCG step by step", caption: "Uses the ranked list from the retrieval-metrics lab. Change it there." });
  const rootB = h("div");
  fig2.append(rootB);
  const nd = ctx.stepper.createStepper(rootB, ndcgSteps(metrics.get()));
  env.track(metrics.on((m) => nd.setSteps(ndcgSteps(m), { keepIndex: true })));
  env.track(() => nd.destroy());
}
