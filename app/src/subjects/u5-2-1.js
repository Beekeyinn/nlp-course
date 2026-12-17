// 5.2.1 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f, thousands strings under values.c. Every number comes from js/core.
import { add, dot, visiblePairs } from "../../../js/core/attention.js";
import { MODEL_PRESETS, modelParams } from "../../../js/core/lm.js";
import { fmt, fmtVec } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";
import { familyData } from "./u5-family.js";

// Compute input: not worked example (768, 12).
const ALT = { width: 1024, heads: 8 };

const ints = (r) => `[${r.join(", ")}]`; // integer rows plain, not 4 dp

export function bind(subject) {
  const { preset, base, maxTokens, examples: ex, facts } = subject.data;
  const p = modelParams(MODEL_PRESETS[preset]);
  // famForward("bert") masks LAST token whatever it is: keep the hidden word last in data.examples.tokens.
  const fam = familyData("bert", ex.tokens);
  const n = fam.n;
  const x = add(add([ex.input.token], [ex.input.segment]), [ex.input.position])[0];
  const maskWeights = fam.att.weights[fam.headRow];

  const headWidth = base.dModel / base.heads;
  const alt = { width: ALT.width, heads: ALT.heads, headWidth: ALT.width / ALT.heads, product: ALT.width * ALT.heads };

  const raw = {
    input: ex.input,
    x,
    n,
    pairs: visiblePairs(n, "full"),
    toyWidth: fam.X[0].length,
    famVocab: fam.words.length,
    maskAt: fam.headRow,
    bestLogit: Math.max(...fam.logits),
    pBest: Math.max(...fam.probs),
    layers: base.layers,
    dModel: base.dModel,
    heads: base.heads,
    dff: base.dff,
    vocab: base.vocab,
    maxTokens,
    headWidth,
    attn: p.attn,
    ff: p.ff,
    perLayer: p.perLayer,
    body: p.body,
    emb: p.emb,
    total: p.total,
    // Published sizes in millions: printed "about N million" beside counted total, never mixed.
    publishedMillions: { base: facts.bertBasePublished.value / 1e6, large: facts.bertLargePublished.value / 1e6 },
    // Compute-question explanations.
    alt,
  };

  // values.s = display strings (toy rows, masked sentence). Strings among raw values (fam.words/tokens/best/kind, facts unit + cite, tokens) are labels, not numbers.
  const s = {
    token: ints(ex.input.token),
    segment: ints(ex.input.segment),
    position: ints(ex.input.position),
    x: ints(x),
    sentence: fam.tokens.map((t, i) => (i === fam.headRow ? "[MASK]" : t)).join(" "),
    maskWeights: fmtVec(maskWeights),
    hidden: fmtVec(fam.hidden),
    // Toy input rows x_j = word row + position encoding (famForward adds no segment row), one per token.
    rows: fam.Xp.map((r) => fmtVec(r)),
    // Worked score of the [MASK] token against token 1: x_6 . x_1 / sqrt(width).
    dot1: fmt(dot(fam.Xp[fam.headRow], fam.Xp[0])),
    rootW: String(Math.sqrt(fam.X[0].length)),
    score1: fmt(dot(fam.Xp[fam.headRow], fam.Xp[0]) / Math.sqrt(fam.X[0].length)),
  };

  // Thousands separators for the big counts.
  const c = Object.fromEntries(["attn", "ff", "perLayer", "body", "emb", "total", "vocab"].map((k) => [k, raw[k].toLocaleString("en-US")]));

  // Same order as the text's options and why (ascending): heads, right, width, width times heads.
  const options = [alt.heads, alt.headWidth, alt.width, alt.product];

  return {
    values: { ...raw, fam, facts, tokens: [...ex.tokens], f: fmtTree(raw), c, s },
    compute: { input: { ...ALT }, options, labels: { width: "model width", heads: "attention heads" } },
  };
}
