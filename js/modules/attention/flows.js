// Five data-flow animations. Block labels mirror Transformer_Lecture_20_Slides slides 12 and 15. Numbers: js/core via derive().
import { causalMask } from "../../core/attention.js";
import { T, dfn, h } from "../../ui/dom.js";
import { renderValues } from "../../ui/stepper.js";
import { D_FF, D_MODEL, TGT_WORDS, derive, toyEditor } from "./toy.js";

const sh = (...d) => `[${d.join(", ")}]`;
const B = (id, label, col, row, colorVar, math) => ({ id, label, x: col * 260, y: row * 200, w: 140, h: 64, colorVar, math }); // 260 pitch = 120-unit edges
const E = (from, to, shape, extra = {}) => ({ from, to, shape, ...extra });
const M = (tex, inWords, values) => ({ tex, inWords, values });
const dims = (s) => ({ n: s.src.length, nt: s.tgt.length + 1, dk: D_MODEL / 2 });
const pk = (edge, label, colorVar, shape) => ({ edge, label, colorVar, shape });

function blockSpec() {
  const hd = (s) => derive(s).enc.mh.heads[0];
  const boxes = [
    B("x", "X: tokens + PE", 0, 0, "--c-emb", (s) => M(T`X\in\mathbb{R}^{n\times d_{\text{model}}}`, "one row per token: its embedding plus its position code.", { X: derive(s).Xp })),
    B("proj", "Project: W_q, W_k, W_v", 1, 0, null, (s) => M(T`\q{Q}=XW_q,\;\k{K}=XW_k,\;\v{V}=XW_v`, "three learned matrices turn each token into a query, a key and a value.", { Q: hd(s).Q, K: hd(s).K, V: hd(s).V })),
    B("cmp", "Compare: Q Kᵀ", 2, 0, null, (s) => M(T`S=\q{Q}\k{K}^{\top}`, "dot every query with every key; big means well matched.", { S: hd(s).scores })),
    B("scl", "Scale ÷ √d_k, + mask", 3, 0, "--c-mask", (s) => M(T`\hat S=\dfrac{S}{\sqrt{d_k}}+\mask{M}`, "shrink the scores so softmax stays sensitive; M adds −∞ where looking is forbidden (none here).", { "d_k": String(dims(s).dk), "Ŝ": hd(s).scaled })),
    B("sm", "Softmax (each row)", 3, 1, "--c-attn", (s) => M(T`\attn{A}=\mathrm{softmax}(\hat S)`, "turn each row of scores into shares that add up to 1.", { A: hd(s).weights })),
    B("mix", "Aggregate: A V", 2, 1, null, (s) => M(T`Z=\attn{A}\,\v{V}`, "each token's output is a weighted blend of the value rows.", { Z: hd(s).output })),
    B("out", "Output Z", 1, 1, null, (s) => M(T`Z\in\mathbb{R}^{n\times d_k}`, "one new vector per token, now carrying information from the tokens it attended to.", { Z: hd(s).output })),
  ];
  const edges = [
    E("x", "proj", (s) => sh(dims(s).n, D_MODEL)),
    E("proj", "cmp", (s) => `Q, K ${sh(dims(s).n, dims(s).dk)}`),
    E("proj", "mix", (s) => `V ${sh(dims(s).n, dims(s).dk)}`),
    E("cmp", "scl", (s) => sh(dims(s).n, dims(s).n)),
    E("scl", "sm", (s) => sh(dims(s).n, dims(s).n)),
    E("sm", "mix", (s) => sh(dims(s).n, dims(s).n)),
    E("mix", "out", (s) => sh(dims(s).n, dims(s).dk)),
  ];
  const steps = (s) => {
    const { n, dk } = dims(s);
    const g = hd(s);
    return [
      { caption: `The ${n} tokens enter as one matrix X, each row an embedding plus its position code.`, active: ["x"], packets: [pk("x>proj", "X", "--c-emb")], values: { X: derive(s).Xp } },
      { caption: "Three learned matrices give every token a query, a key and a value.", active: ["proj"], packets: [pk("proj>cmp", "Q", "--c-q", sh(n, dk)), pk("proj>cmp", "K", "--c-k", sh(n, dk)), pk("proj>mix", "V", "--c-v", sh(n, dk))], values: { Q: g.Q, K: g.K, V: g.V } },
      { caption: "Compare: dot every query with every key to fill an n by n score table.", active: ["cmp"], packets: [pk("cmp>scl", "S", "--c-attn")], values: { scores: g.scores } },
      { caption: "Scale the scores by √d_k and add the mask, which is all zeros for an encoder.", active: ["scl"], packets: [pk("scl>sm", "Ŝ", "--c-attn")], values: { scaled: g.scaled } },
      { caption: "Softmax turns every row into attention weights that add up to 1.", active: ["sm"], packets: [pk("sm>mix", "A", "--c-attn")], values: { weights: g.weights } },
      { caption: "Aggregate: each token takes a weighted blend of the value rows.", active: ["mix", "out"], packets: [pk("mix>out", "Z", "--c-v")], values: { output: g.output } },
    ];
  };
  return { boxes, edges, steps };
}

function multiSpec() {
  const mh = (s) => derive(s).enc.mh;
  const headMath = (i) => (s) =>
    M(T`\mathrm{head}_${i + 1}=\mathrm{Attention}(XW_q^{(${i + 1})},\,XW_k^{(${i + 1})},\,XW_v^{(${i + 1})})`, "this head compares tokens using only its own slice of the features.", { weights: mh(s).heads[i].weights, output: mh(s).heads[i].output });
  const boxes = [
    B("x", "X", 0, 0.5, "--c-emb", (s) => M(T`X\in\mathbb{R}^{n\times d_{\text{model}}}`, "the same input goes to every head.", { X: derive(s).Xp })),
    B("h1", "Head 1", 1, 0, null, headMath(0)),
    B("h2", "Head 2", 1, 1, null, headMath(1)),
    B("cat", "Concat", 2, 0.5, null, (s) => M(T`\mathrm{Concat}(\mathrm{head}_1,\mathrm{head}_2)`, "place the head outputs side by side along the feature axis.", { concat: mh(s).concat })),
    B("wo", "× W_O", 3, 0.5, null, (s) => M(T`Z=\mathrm{Concat}\,W_O`, "W_O mixes the heads back into d_model features.", { Z: mh(s).output })),
    B("out", "Output Z", 4, 0.5, null, (s) => M(T`Z\in\mathbb{R}^{n\times d_{\text{model}}}`, "same shape as the input, so layers can be stacked.", { Z: mh(s).output })),
  ];
  const edges = [
    E("x", "h1", (s) => sh(dims(s).n, D_MODEL)),
    E("x", "h2", (s) => sh(dims(s).n, D_MODEL)),
    E("h1", "cat", (s) => sh(dims(s).n, dims(s).dk)),
    E("h2", "cat", (s) => sh(dims(s).n, dims(s).dk)),
    E("cat", "wo", (s) => sh(dims(s).n, 2 * dims(s).dk)),
    E("wo", "out", (s) => sh(dims(s).n, D_MODEL)),
  ];
  const steps = (s) => {
    const { n, dk } = dims(s);
    const m = mh(s);
    return [
      { caption: "The same input X goes to both heads.", active: ["x"], packets: [pk("x>h1", "X", "--c-emb"), pk("x>h2", "X", "--c-emb")], values: { X: derive(s).Xp } },
      { caption: "Each head runs its own attention on its own slice and makes its own map.", active: ["h1", "h2"], packets: [pk("h1>cat", "head 1", "--c-attn", sh(n, dk)), pk("h2>cat", "head 2", "--c-attn", sh(n, dk))], values: { "head 1 weights": m.heads[0].weights, "head 2 weights": m.heads[1].weights } },
      { caption: "Concatenate: put the two head outputs side by side.", active: ["cat"], packets: [pk("cat>wo", "concat", "--c-v")], values: { concat: m.concat } },
      { caption: "Multiply by W_O so the heads can mix, giving d_model features again.", active: ["wo", "out"], packets: [pk("wo>out", "Z", "--c-v")], values: { Z: m.output } },
    ];
  };
  return { boxes, edges, steps };
}

function maskedCrossSpec() {
  const D = (s) => derive(s);
  const boxes = [
    B("tgt", "Shifted target + PE", 0, 0, "--c-emb", (s) => M(T`Y\in\mathbb{R}^{n_t\times d_{\text{model}}}`, "the target so far, shifted right so the first input is the start token.", { words: D(s).yTok.join(" "), Y: D(s).Yp })),
    B("mask", "Causal mask M", 1, 1, "--c-mask", (s) => M(T`\mask{M}_{ij}=\begin{cases}0&j\le i\\-\infty&j>i\end{cases}`, "a word may look at itself and the past, never the future. A −∞ entry is masked (blocked).", { M: causalMask(dims(s).nt) })),
    B("msa", "Masked self-attention", 1, 0, null, (s) => M(T`\mathrm{softmax}\!\left(\dfrac{Q_dK_d^{\top}}{\sqrt{d_k}}+\mask{M}\right)V_d`, "decoder words attend to earlier decoder words only; masked scores become −∞ before softmax.", { "head 1 weights": D(s).dec.msa.heads[0].weights, output: D(s).dec.msa.output })),
    B("enc", "Encoder memory H", 2, 1, "--c-emb", (s) => M(T`\k{K_e}=H W_k,\;\v{V_e}=H W_v`, "the finished source representation supplies the keys and values.", { H: D(s).enc.output })),
    B("cross", "Cross-attention", 2, 0, null, (s) => M(T`\mathrm{softmax}\!\left(\dfrac{Q_dK_e^{\top}}{\sqrt{d_k}}\right)V_e`, "no mask: each target word may look at every source word.", { "head 1 weights": D(s).dec.cross.heads[0].weights, output: D(s).dec.cross.output })),
    B("ctx", "Context for each target word", 3, 0, null, (s) => M(T`\text{context}\in\mathbb{R}^{n_t\times d_{\text{model}}}`, "target words enriched with the source words they attended to.", { context: D(s).dec.cross.output })),
  ];
  const edges = [
    E("tgt", "msa", (s) => sh(dims(s).nt, D_MODEL)),
    E("mask", "msa", (s) => sh(dims(s).nt, dims(s).nt)),
    E("msa", "cross", (s) => sh(dims(s).nt, D_MODEL)),
    E("enc", "cross", (s) => sh(dims(s).n, D_MODEL)),
    E("cross", "ctx", (s) => sh(dims(s).nt, D_MODEL)),
  ];
  const steps = (s) => {
    const { n, nt, dk } = dims(s);
    return [
      { caption: `The target so far, ${D(s).yTok.join(" ")}, enters shifted right.`, active: ["tgt"], packets: [pk("tgt>msa", "Y", "--c-emb")], values: { Y: D(s).Yp } },
      { caption: "The causal mask adds −∞ above the diagonal so no word can see the future (−∞ means masked).", active: ["mask"], packets: [pk("mask>msa", "M", "--c-mask")], values: { M: causalMask(nt) } },
      { caption: "Masked self-attention: each target word blends only itself and earlier words.", active: ["msa"], packets: [pk("msa>cross", "Y′", "--c-q")], values: { "head 1 weights": D(s).dec.msa.heads[0].weights } },
      { caption: "The encoder memory offers its keys and values to the decoder.", active: ["enc"], packets: [pk("enc>cross", "K", "--c-k", sh(n, dk)), pk("enc>cross", "V", "--c-v", sh(n, dk))], values: { H: D(s).enc.output } },
      { caption: "Cross-attention: each target word looks over all source words and takes a weighted blend.", active: ["cross", "ctx"], packets: [pk("cross>ctx", "context", "--c-v")], values: { "head 1 weights": D(s).dec.cross.heads[0].weights, "head 2 weights": D(s).dec.cross.heads[1].weights } },
    ];
  };
  return { boxes, edges, steps };
}

function encoderSpec() {
  const D = (s) => derive(s);
  const boxes = [
    B("emb", "Source + PE", 0, 0, "--c-emb", (s) => M(T`X=\text{embedding}+\pos{PE}`, "each word's vector plus its position code.", { words: s.src.join(" "), X: D(s).Xp })),
    B("sa", "Self-attention", 1, 0, null, (s) => M(T`\mathrm{MultiHead}(X,X,X)`, "every source word looks at every source word, in 2 heads.", { "head 1 weights": D(s).enc.mh.heads[0].weights, output: D(s).enc.mh.output })),
    B("an1", "Add & Norm", 2, 0, null, (s) => M(T`H_1=\mathrm{LN}(X+\mathrm{SA}(X))`, "add the input back (residual), then rescale each row to mean 0 and variance 1.", { H1: D(s).enc.an1 })),
    B("ffn", "Feed-forward", 3, 0, null, (s) => M(T`\mathrm{FFN}(x)=W_2\,\mathrm{ReLU}(W_1x+b_1)+b_2`, `the same small network on every token: widen to ${D_FF}, keep the positives, narrow back.`, { hidden: D(s).enc.ffn.hidden, output: D(s).enc.ffn.output })),
    B("an2", "Add & Norm", 3, 1, null, (s) => M(T`H=\mathrm{LN}(H_1+\mathrm{FFN}(H_1))`, "second residual and normalisation.", { H: D(s).enc.output })),
    B("mem", "Encoder memory H", 2, 1, "--c-emb", (s) => M(T`H\in\mathbb{R}^{n\times d_{\text{model}}}`, "what the decoder will read as keys and values.", { H: D(s).enc.output })),
  ];
  const edges = [
    E("emb", "sa", (s) => sh(dims(s).n, D_MODEL)),
    E("sa", "an1", (s) => sh(dims(s).n, D_MODEL)),
    E("emb", "an1", () => "residual", { via: [[70, -60], [590, -60]] }),
    E("an1", "ffn", (s) => sh(dims(s).n, D_MODEL)),
    E("ffn", "an2", (s) => sh(dims(s).n, D_MODEL)),
    E("an1", "an2", () => "residual"),
    E("an2", "mem", (s) => sh(dims(s).n, D_MODEL)),
  ];
  const steps = (s) => {
    const e = D(s).enc;
    return [
      { caption: `The words ${s.src.join(", ")} enter as vectors plus position codes.`, active: ["emb"], packets: [pk("emb>sa", "X", "--c-emb")], values: { X: D(s).Xp } },
      { caption: "Self-attention mixes information between words; a copy of X skips ahead as the residual.", active: ["sa"], packets: [pk("sa>an1", "SA(X)", "--c-attn"), pk("emb>an1", "X", "--c-emb")], values: { output: e.mh.output } },
      { caption: "Add & Norm combines the two and rescales each row.", active: ["an1"], packets: [pk("an1>ffn", "H₁", null), pk("an1>an2", "H₁", null)], values: { H1: e.an1 } },
      { caption: `The feed-forward network works on each word alone, widening to ${D_FF} and narrowing back.`, active: ["ffn"], packets: [pk("ffn>an2", "FFN(H₁)", null)], values: { hidden: e.ffn.hidden, output: e.ffn.output } },
      { caption: "A second Add & Norm finishes the layer. The result is the encoder memory.", active: ["an2", "mem"], packets: [pk("an2>mem", "H", "--c-emb")], values: { H: e.output } },
    ];
  };
  return { boxes, edges, steps };
}

function decoderSpec() {
  const D = (s) => derive(s);
  const boxes = [
    B("emb", "Shifted target + PE", 0, 0, "--c-emb", (s) => M(T`Y=\text{embedding}+\pos{PE}`, "the target so far, shifted right, plus position codes.", { words: D(s).yTok.join(" "), Y: D(s).Yp })),
    B("msa", "Masked self-attention", 1, 0, null, (s) => M(T`\mathrm{softmax}\!\left(\dfrac{QK^{\top}}{\sqrt{d_k}}+\mask{M}\right)V`, "each word looks only at itself and earlier words.", { "head 1 weights": D(s).dec.msa.heads[0].weights, output: D(s).dec.msa.output })),
    B("an1", "Add & Norm", 2, 0, null, (s) => M(T`\mathrm{LN}(Y+\mathrm{MSA}(Y))`, "residual add, then rescale each row.", { output: D(s).dec.an1 })),
    B("cross", "Cross-attention", 3, 0, null, (s) => M(T`\mathrm{softmax}\!\left(\dfrac{Q_dK_e^{\top}}{\sqrt{d_k}}\right)V_e`, "queries from the decoder, keys and values from the encoder memory.", { "head 1 weights": D(s).dec.cross.heads[0].weights, output: D(s).dec.cross.output })),
    B("mem", "Encoder memory H", 4, 0, "--c-emb", (s) => M(T`H\in\mathbb{R}^{n\times d_{\text{model}}}`, "the source sentence, already read by the encoder.", { H: D(s).enc.output })),
    B("an2", "Add & Norm", 3, 1, null, (s) => M(T`\mathrm{LN}(A_1+\mathrm{CA}(A_1))`, "second residual add and rescale.", { output: D(s).dec.an2 })),
    B("ffn", "Feed-forward", 2, 1, null, (s) => M(T`W_2\,\mathrm{ReLU}(W_1x+b_1)+b_2`, "the same small network on every word.", { hidden: D(s).dec.ffn.hidden, output: D(s).dec.ffn.output })),
    B("an3", "Add & Norm", 1, 1, null, (s) => M(T`\mathrm{LN}(A_2+\mathrm{FFN}(A_2))`, "third residual add and rescale; the decoder state is ready.", { output: D(s).dec.output })),
    B("lin", "Linear + softmax", 0, 1, "--c-attn", (s) => M(T`p=\attn{\mathrm{softmax}}(h_{\text{last}}E^{\top})`, "score the last word's vector against every vocabulary word, then turn scores into probabilities.", { logits: D(s).logits })),
    B("next", "Next-token probabilities", 0, 2, "--c-attn", (s) => M(T`p(w\mid\text{prefix})`, "the model's guess for the next word. These weights are untrained, so the guess is not meaningful.", { ...Object.fromEntries(TGT_WORDS.map((w, i) => [w, D(s).probs[i]])), "best guess": D(s).best })),
  ];
  const edges = [
    E("emb", "msa", (s) => sh(dims(s).nt, D_MODEL)),
    E("msa", "an1", (s) => sh(dims(s).nt, D_MODEL)),
    E("an1", "cross", (s) => `Q ${sh(dims(s).nt, D_MODEL)}`),
    E("mem", "cross", (s) => `K, V ${sh(dims(s).n, D_MODEL)}`),
    E("cross", "an2", (s) => sh(dims(s).nt, D_MODEL)),
    E("an2", "ffn", (s) => sh(dims(s).nt, D_MODEL)),
    E("ffn", "an3", (s) => sh(dims(s).nt, D_MODEL)),
    E("an3", "lin", (s) => sh(dims(s).nt, D_MODEL)),
    E("lin", "next", () => sh(TGT_WORDS.length)),
  ];
  const steps = (s) => {
    const d = D(s).dec;
    return [
      { caption: `The target so far, ${D(s).yTok.join(" ")}, enters shifted right with position codes.`, active: ["emb"], packets: [pk("emb>msa", "Y", "--c-emb")], values: { Y: D(s).Yp } },
      { caption: "Masked self-attention: each word sees only itself and earlier words.", active: ["msa"], packets: [pk("msa>an1", "MSA", "--c-attn")], values: { "head 1 weights": d.msa.heads[0].weights } },
      { caption: "Add & Norm keeps the input and rescales each row.", active: ["an1"], packets: [pk("an1>cross", "Q", "--c-q"), pk("mem>cross", "K", "--c-k"), pk("mem>cross", "V", "--c-v")], values: { A1: d.an1 } },
      { caption: "Cross-attention: decoder queries read the encoder's keys and values.", active: ["cross", "mem"], packets: [pk("cross>an2", "CA", "--c-attn")], values: { "head 1 weights": d.cross.heads[0].weights } },
      { caption: "A second Add & Norm, then the feed-forward network on every word.", active: ["an2"], packets: [pk("an2>ffn", "A₂", null)], values: { A2: d.an2 } },
      { caption: "The feed-forward network widens, keeps the positives, and narrows back.", active: ["ffn"], packets: [pk("ffn>an3", "FFN", null)], values: { output: d.ffn.output } },
      { caption: "A third Add & Norm gives the final decoder states.", active: ["an3"], packets: [pk("an3>lin", "h", "--c-hidden")], values: { states: d.output } },
      { caption: "Linear + softmax scores the last word against the vocabulary and gives next-word probabilities.", active: ["lin", "next"], packets: [pk("lin>next", "p", "--c-attn")], values: { ...Object.fromEntries(TGT_WORDS.map((w, i) => [w, D(s).probs[i]])), "best guess": D(s).best } },
    ];
  };
  return { boxes, edges, steps };
}

// Live readouts for the flows whose token selects would otherwise change only a closed panel: the chosen words and the numbers they move.
const lastRow = (M) => M[M.length - 1];
function maskedCrossReadout(s) {
  const D = derive(s);
  return {
    "chosen source words": s.src.join(" "),
    "chosen target words (shifted right)": D.yTok.join(" "),
    "masked self-attention, head 1 weights": D.dec.msa.heads[0].weights,
    "last target word over the source, head 1": lastRow(D.dec.cross.heads[0].weights),
  };
}
function decoderReadout(s) {
  const D = derive(s);
  return {
    "chosen source words": s.src.join(" "),
    "chosen target words (shifted right)": D.yTok.join(" "),
    ...Object.fromEntries(TGT_WORDS.map((w, i) => [`p(${w})`, D.probs[i]])),
    "best guess (untrained)": D.best,
  };
}

function mountFlow(parent, env, toy, { title, caption, tgt = false, spec, readout = null, allowNa = false }) {
  const body = env.ctx.sections.collapsible(parent, title);
  body.parentElement.open = true;
  const fig = env.visual(body, "dataflow", { caption });
  const ed = h("div", { class: "ctl-row" });
  toyEditor(ed, toy, "src");
  if (tgt) toyEditor(ed, toy, "tgt");
  const root = h("div");
  // Step values of the mask flow print −∞ for masked pairs; the live-output check lets that through.
  if (allowNa) root.setAttribute("data-allow-na", "");
  const live = readout ? h("dl", { class: "st-values" }) : null;
  const paint = (s) => live && renderValues(live, readout(s));
  paint(toy.get());
  fig.append(ed, ...(live ? [live] : []), root);
  const df = env.ctx.dataflow.createDataFlow(root, { ...spec(), state: toy.get() });
  const off = toy.on((s) => {
    paint(s);
    df.update(s);
  });
  env.track(() => {
    off();
    df.destroy();
  });
}

export function buildFlows(body, env, toy) {
  mountFlow(body, env, toy, { title: "1. Attention block (one head)", caption: `The five steps of the slides: project, compare, scale and mask, normalise with ${dfn("softmax")}, aggregate. Select any box for its math and numbers.`, spec: blockSpec });
  mountFlow(body, env, toy, { title: "2. Multi-head attention", caption: `Two ${dfn("head", "heads")} run side by side, then their outputs are ${dfn("concatenation", "concatenated")} and mixed by ${dfn("w_o", "W_O")}.`, spec: multiSpec });
  mountFlow(body, env, toy, { title: "3. Masked self-attention and cross-attention", caption: `The ${dfn("decoder")}'s two attention steps: look back at the target under a ${dfn("causal mask")}, then look across at the source with ${dfn("cross-attention")}.`, tgt: true, spec: maskedCrossSpec, readout: maskedCrossReadout, allowNa: true });
  mountFlow(body, env, toy, { title: "4. Transformer encoder layer", caption: `Source + PE, ${dfn("self-attention")}, ${dfn("add & norm")} (a ${dfn("residual connection")} then ${dfn("layer normalisation")}), ${dfn("feed-forward network")}, Add & Norm, then the ${dfn("encoder")} memory.`, spec: encoderSpec });
  mountFlow(body, env, toy, { title: "5. Transformer decoder layer", caption: `Shifted target, masked self-attention, cross-attention to the encoder memory, feed-forward, then next-word probabilities (${dfn("logits")} through softmax). The weights are ${dfn("untrained")}.`, tgt: true, spec: decoderSpec, readout: decoderReadout });
}
