// Data-flow animations for BERT, GPT, T5, LLaMA on the same 3-token input. Untrained single-head toy (d = 4); numbers: js/core/lm.js famForward().
import { visibilityGrid } from "../../core/attention.js";
import { FAM_D, FAM_WORDS, famForward, ropeScore } from "../../core/lm.js";
import { T, dfn, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { selectField } from "../../ui/forms.js";
import { B, E, M, pk, sh } from "./kit.js";

const F = (kind) => (s) => famForward(kind, s.tokens);
const best = (f) => `${f.best} (${fmt(Math.max(...f.probs), 4)})`;
const probsOf = (f) => Object.fromEntries(FAM_WORDS.map((w, i) => [`p(${w})`, f.probs[i]]));

// Live summary under each flow's word selects: the input as the model sees it, the winner and every probability.
// Changing any select moves at least the "input" or "true word" line, so each control has a visible effect in its own figure.
const READOUT = {
  bert: (s) => {
    const f = F("bert")(s);
    return { "input the model sees": [...s.tokens.slice(0, -1), "[MASK]"].join(" "), "true word (hidden)": s.tokens[s.tokens.length - 1], "most likely word": best(f), ...probsOf(f) };
  },
  gpt: (s) => {
    const f = F("gpt")(s);
    return { "input the model sees": s.tokens.join(" "), "most likely next word": best(f), ...probsOf(f) };
  },
  t5: (s) => {
    const f = F("t5")(s);
    return { "source the encoder reads": s.tokens.join(" "), "most likely first output word": best(f), ...probsOf(f) };
  },
  llama: (s) => {
    const f = F("llama")(s);
    return { "input the model sees": s.tokens.join(" "), "most likely next word": best(f), ...probsOf(f) };
  },
};

function bertSpec() {
  const f = F("bert");
  const boxes = [
    B("in", "Tokens, last → [MASK]", 0, 0, null, (s) => M(T`x_n\leftarrow[\text{MASK}]`, "the last word is hidden; the other words stay.", { words: [...s.tokens.slice(0, -1), "[MASK]"].join(" "), X: f(s).X })),
    B("emb", "Embed + position", 1, 0, "--c-emb", (s) => M(T`X'=X+\pos{PE}`, "add a position code to each word vector.", { "X′": f(s).Xp })),
    B("att", "Self-attention: full", 2, 0, "--c-attn", (s) => M(T`\attn{A}=\mathrm{softmax}\!\left(\dfrac{X'X'^{\top}}{\sqrt{d}}\right)`, "no mask: every position, including [MASK], reads every position, left and right.", { "who may read whom": visibilityGrid(f(s).n, "full"), weights: f(s).att.weights })),
    B("head", "Output head at [MASK]", 2, 1, null, (s) => M(T`z=h_{[\text{MASK}]}\,E^{\top}`, "take the [MASK] row and score it against every word vector in the vocabulary.", { "h at [MASK]": f(s).hidden, logits: f(s).logits })),
    B("out", "Softmax → word", 1, 1, "--c-prob", (s) => M(T`p(w\mid\text{context})=\mathrm{softmax}(z)`, "turn scores into probabilities over the vocabulary.", { ...probsOf(f(s)), best: best(f(s)) })),
    B("obj", "Objective: fill the blank", 0, 1, null, (s) => M(T`\mathcal{L}=-\ln p(w_{\text{true}}\mid\text{both sides})`, "masked language modelling: the loss is the surprise at the true word.", { "true word": s.tokens[s.tokens.length - 1], loss: -Math.log(f(s).probs[FAM_WORDS.indexOf(s.tokens[s.tokens.length - 1])]) })),
  ];
  const edges = [
    E("in", "emb", (s) => sh(f(s).n, FAM_D)),
    E("emb", "att", (s) => sh(f(s).n, FAM_D)),
    E("att", "head", () => sh(FAM_D)),
    E("head", "out", () => sh(FAM_WORDS.length)),
    E("out", "obj", () => sh(FAM_WORDS.length)),
  ];
  const steps = (s) => [
    { caption: `Input: ${s.tokens.slice(0, -1).join(" ")} [MASK]. The hidden word is what the model must recover.`, active: ["in"], packets: [pk("in>emb", "X", "--c-emb")], values: { X: f(s).X } },
    { caption: "Position codes are added so the model can tell the words apart by place.", active: ["emb"], packets: [pk("emb>att", "X′", "--c-emb")], values: { "X′": f(s).Xp } },
    { caption: "Full attention: every word, [MASK] included, reads all the others, on both sides.", active: ["att"], packets: [pk("att>head", "h", "--c-attn")], values: { weights: f(s).att.weights } },
    { caption: "The [MASK] row is scored against every word vector in the vocabulary.", active: ["head"], packets: [pk("head>out", "z", null)], values: { logits: f(s).logits } },
    { caption: "Softmax gives a probability for every candidate word. The loss compares it with the true word.", active: ["out", "obj"], packets: [pk("out>obj", "p", "--c-prob")], values: { ...probsOf(f(s)), best: best(f(s)) } },
  ];
  return { boxes, edges, steps };
}

function gptSpec() {
  const f = F("gpt");
  const boxes = [
    B("in", "Tokens so far", 0, 0, null, (s) => M(T`x_1,\dots,x_n`, "the words written so far; there is no hidden slot.", { words: s.tokens.join(" "), X: f(s).X })),
    B("emb", "Embed + position", 1, 0, "--c-emb", (s) => M(T`X'=X+\pos{PE}`, "add a position code to each word vector.", { "X′": f(s).Xp })),
    B("att", "Self-attention: causal", 2, 0, "--c-attn", (s) => M(T`\attn{A}=\mathrm{softmax}\!\left(\dfrac{X'X'^{\top}}{\sqrt{d}}+\mask{M}\right)`, "the mask adds −∞ above the diagonal, so a word reads itself and the past only.", { "who may read whom": visibilityGrid(f(s).n, "causal"), weights: f(s).att.weights })),
    B("head", "Output head at last word", 2, 1, null, (s) => M(T`z=h_{n}\,E^{\top}`, "only the last row is needed to pick the next word.", { "h at last word": f(s).hidden, logits: f(s).logits })),
    B("out", "Softmax → next word", 1, 1, "--c-prob", (s) => M(T`p(x_{n+1}\mid x_{\le n})=\mathrm{softmax}(z)`, "a probability for every possible next word.", { ...probsOf(f(s)), best: best(f(s)) })),
    B("obj", "Objective: next word", 0, 1, null, (s) => M(T`\mathcal{L}=-\sum_t\ln p(x_t\mid x_{<t})`, "autoregressive training: every position predicts the word after it, using only the left.", { "predictions per sentence": String(s.tokens.length) })),
  ];
  const edges = [
    E("in", "emb", (s) => sh(f(s).n, FAM_D)),
    E("emb", "att", (s) => sh(f(s).n, FAM_D)),
    E("att", "head", () => sh(FAM_D)),
    E("head", "out", () => sh(FAM_WORDS.length)),
    E("out", "obj", () => sh(FAM_WORDS.length)),
  ];
  const steps = (s) => [
    { caption: `Input: ${s.tokens.join(" ")}. The model will write the next word.`, active: ["in"], packets: [pk("in>emb", "X", "--c-emb")], values: { X: f(s).X } },
    { caption: "Position codes are added, exactly as in the masked model.", active: ["emb"], packets: [pk("emb>att", "X′", "--c-emb")], values: { "X′": f(s).Xp } },
    { caption: "Causal attention: each word reads only itself and earlier words. Look at the triangle of weights.", active: ["att"], packets: [pk("att>head", "h", "--c-attn")], values: { weights: f(s).att.weights } },
    { caption: "The last row is scored against every word vector.", active: ["head"], packets: [pk("head>out", "z", null)], values: { logits: f(s).logits } },
    { caption: "Softmax gives the next-word probabilities. Training would reward the true next word.", active: ["out", "obj"], packets: [pk("out>obj", "p", "--c-prob")], values: { ...probsOf(f(s)), best: best(f(s)) } },
  ];
  return { boxes, edges, steps };
}

function t5Spec() {
  const f = F("t5");
  const boxes = [
    B("in", "Source words", 0, 0, null, (s) => M(T`x_1,\dots,x_n`, "the whole input text, read at once.", { words: s.tokens.join(" "), X: f(s).X })),
    B("enc", "Encoder: full attention", 1, 0, "--c-attn", (s) => M(T`H=\mathrm{Encoder}(X')`, "the encoder is bidirectional: every source word reads every source word.", { "who may read whom": visibilityGrid(f(s).n, "full"), weights: f(s).enc.weights })),
    B("mem", "Encoder memory H", 2, 0, "--c-emb", (s) => M(T`\k{K_e}=HW_k,\;\v{V_e}=HW_v`, "the finished source representation supplies keys and values to the decoder.", { H: f(s).enc.output })),
    B("cross", "Cross-attention", 3, 0, "--c-attn", (s) => M(T`\mathrm{softmax}\!\left(\dfrac{Q_dK_e^{\top}}{\sqrt{d}}\right)V_e`, "the decoder's query reads the source: no mask here, the whole source is known.", { weights: f(s).cross.weights })),
    B("bos", "Start token", 0, 1, null, (s) => M(T`y_0=\langle s\rangle`, "the decoder begins from a start token and writes the output one word at a time.", { Y: f(s).Y })),
    B("dec", "Decoder: causal attention", 1, 1, "--c-attn", (s) => M(T`\mathrm{softmax}\!\left(\dfrac{Q_dK_d^{\top}}{\sqrt{d}}+\mask{M}\right)V_d`, "the decoder reads its own output so far, causally.", { "decoder state": f(s).msa.output })),
    B("out", "Head → first output word", 3, 1, "--c-prob", (s) => M(T`p(y_1\mid x,y_0)=\mathrm{softmax}(hE^{\top})`, "the output word depends on both the source and the words already written.", { ...probsOf(f(s)), best: best(f(s)) })),
  ];
  const edges = [
    E("in", "enc", (s) => sh(f(s).n, FAM_D)),
    E("enc", "mem", (s) => sh(f(s).n, FAM_D)),
    E("mem", "cross", (s) => sh(f(s).n, FAM_D)),
    E("bos", "dec", () => sh(1, FAM_D)),
    E("dec", "cross", () => sh(1, FAM_D)),
    E("cross", "out", () => sh(1, FAM_D)),
  ];
  const steps = (s) => [
    { caption: `Source: ${s.tokens.join(" ")}. The encoder will read all of it.`, active: ["in"], packets: [pk("in>enc", "X", "--c-emb")], values: { X: f(s).X } },
    { caption: "Encoder: full attention builds a representation of the source (the memory).", active: ["enc", "mem"], packets: [pk("enc>mem", "H", "--c-emb"), pk("mem>cross", "K, V", "--c-k")], values: { weights: f(s).enc.weights } },
    { caption: "The decoder starts from a start token and attends causally to itself.", active: ["bos", "dec"], packets: [pk("bos>dec", "y₀", "--c-emb"), pk("dec>cross", "Q", "--c-q")], values: { "decoder state": f(s).msa.output } },
    { caption: "Cross-attention: the decoder's query reads the encoder memory.", active: ["cross"], packets: [pk("cross>out", "ctx", "--c-attn")], values: { weights: f(s).cross.weights } },
    { caption: "The head scores the vocabulary and the first output word is chosen.", active: ["out"], packets: [], values: { ...probsOf(f(s)), best: best(f(s)) } },
  ];
  return { boxes, edges, steps };
}

function llamaSpec() {
  const f = F("llama");
  const last = (s) => f(s).n - 1;
  const boxes = [
    B("in", "Tokens", 0, 0, null, (s) => M(T`x_1,\dots,x_n`, "the words so far, as in any decoder-only model. No position code is added here.", { words: s.tokens.join(" "), X: f(s).X })),
    B("n1", "RMSNorm", 1, 0, null, (s) => M(T`\mathrm{RMSNorm}(x)=\dfrac{x}{\sqrt{\tfrac1d\sum_i x_i^2+\epsilon}}`, "rescale each word vector to unit root-mean-square. Unlike layer norm it never subtracts the mean.", { "rms of first word": Math.hypot(...f(s).X[0]) / Math.sqrt(FAM_D), normalised: f(s).norm1 })),
    B("rope", "RoPE on Q and K", 2, 0, "--c-q", (s) => M(T`\mathrm{RoPE}(x,p)=\text{rotate each pair }(x_{2i},x_{2i+1})\text{ by angle }p\,\theta_i`, "position is a rotation of the vector, so the score q·k depends only on the distance between positions.", { "rotated Q, K": f(s).Qr, "score at positions (3, 1)": ropeScore(f(s).norm1[0], f(s).norm1[1], 3, 1), "score at positions (5, 3)": ropeScore(f(s).norm1[0], f(s).norm1[1], 5, 3) })),
    B("att", "Causal attention + residual", 3, 0, "--c-attn", (s) => M(T`h_1=x+\mathrm{softmax}\!\left(\dfrac{Q_rK_r^{\top}}{\sqrt{d}}+\mask{M}\right)V`, "the same causal attention as GPT, with the input added back (residual).", { "who may read whom": visibilityGrid(f(s).n, "causal"), weights: f(s).att.weights })),
    B("n2", "RMSNorm", 3, 1, null, (s) => M(T`\mathrm{RMSNorm}(h_1)`, "normalise again before the feed-forward block.", { normalised: f(s).norm2 })),
    B("ffn", "SwiGLU feed-forward", 2, 1, "--c-hidden", (s) => M(T`\mathrm{SwiGLU}(x)=\bigl(\mathrm{SiLU}(xW_g)\odot xW_u\bigr)W_d`, "one branch (the gate) decides how much of the other branch to let through.", { "gate SiLU(xW_g)": f(s).ff[last(s)].gate, "up xW_u": f(s).ff[last(s)].u, "hidden = gate ⊙ up": f(s).ff[last(s)].hidden, output: f(s).ff[last(s)].output })),
    B("res", "Add residual", 1, 1, null, (s) => M(T`h_2=h_1+\mathrm{SwiGLU}(\mathrm{RMSNorm}(h_1))`, "add the block's output to its input.", { "h₂": f(s).res2 })),
    B("out", "Head → next word", 0, 1, "--c-prob", (s) => M(T`p(x_{n+1}\mid x_{\le n})=\mathrm{softmax}(h_{2,n}E^{\top})`, "score the last row against every word vector.", { ...probsOf(f(s)), best: best(f(s)) })),
  ];
  const edges = [
    E("in", "n1", (s) => sh(f(s).n, FAM_D)),
    E("n1", "rope", (s) => sh(f(s).n, FAM_D)),
    E("rope", "att", (s) => sh(f(s).n, FAM_D)),
    E("att", "n2", (s) => sh(f(s).n, FAM_D)),
    E("n2", "ffn", (s) => sh(f(s).n, FAM_D)),
    E("ffn", "res", (s) => sh(f(s).n, FAM_D)),
    E("res", "out", () => sh(FAM_D)),
  ];
  const steps = (s) => [
    { caption: `Input: ${s.tokens.join(" ")}. Compared with GPT-2 there is no added position code.`, active: ["in"], packets: [pk("in>n1", "X", "--c-emb")], values: { X: f(s).X } },
    { caption: "RMSNorm rescales each word vector by its root-mean-square.", active: ["n1"], packets: [pk("n1>rope", "x̂", null)], values: { normalised: f(s).norm1 } },
    { caption: "RoPE rotates queries and keys by their position, so attention sees relative distance.", active: ["rope"], packets: [pk("rope>att", "Q, K", "--c-q")], values: { "rotated Q, K": f(s).Qr } },
    { caption: "Causal attention mixes the words, and the input is added back.", active: ["att"], packets: [pk("att>n2", "h₁", "--c-attn")], values: { weights: f(s).att.weights } },
    { caption: "SwiGLU: a gate branch scales a second branch, then a down-projection returns to d.", active: ["n2", "ffn"], packets: [pk("ffn>res", "ff", "--c-hidden")], values: { hidden: f(s).ff[last(s)].hidden } },
    { caption: "Add the residual, then score the last word against the vocabulary.", active: ["res", "out"], packets: [pk("res>out", "h₂", null)], values: { ...probsOf(f(s)), best: best(f(s)) } },
  ];
  return { boxes, edges, steps };
}

// 3 selects choose the toy input; same state drives all four flows.
function tokenFields(st, env) {
  return st.get().tokens.map((w, i) => {
    const f = selectField(`Word ${i + 1}`, FAM_WORDS.map((x) => [x, x]), w, (v) => st.set({ tokens: st.get().tokens.map((t, j) => (j === i ? v : t)) }));
    env.track(st.on((s) => f.sync(s.tokens[i])));
    return f.el;
  });
}

export function buildFamilyFlows(body, env, mountFlow) {
  const st = store({ tokens: ["the", "cat", "sat"] });
  const common = { store: st };
  const specs = [
    ["3. BERT: encoder, masked language model", `Same three words, one hidden. ${dfn("bert")} is ${dfn("encoder-only")}: it reads both sides to fill the ${dfn("mask token", "[MASK]")}. The weights are ${dfn("untrained")}.`, bertSpec, READOUT.bert],
    ["4. GPT: decoder, next word", `${dfn("gpt")} is ${dfn("decoder-only")}: a ${dfn("causal mask")} hides the future and the model predicts the next word. The weights are ${dfn("untrained")}.`, gptSpec, READOUT.gpt],
    ["5. T5: encoder-decoder, text to text", `${dfn("t5")} reads the source with an encoder and writes the output with a decoder that consults the encoder through ${dfn("cross-attention")}.`, t5Spec, READOUT.t5],
    ["6. LLaMA: a modern decoder", `Same decoder idea as GPT, with three changes: ${dfn("rmsnorm", "RMSNorm")}, ${dfn("rope", "RoPE")} for position and ${dfn("swiglu", "SwiGLU")} for the feed-forward block. Not covered in slides: these internals.`, llamaSpec, READOUT.llama],
  ];
  specs.forEach(([title, caption, spec, readout]) => mountFlow(body, env, { ...common, title, caption, spec, readout, fields: tokenFields(st, env) }));
}
