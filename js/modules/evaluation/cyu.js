// Check your understanding: one conceptual, one numeric with live checker, one "what breaks if".
import { arithmeticMean, brevityPenalty, evalTokens, geometricMean, modifiedPrecision, naivePrecision } from "../../core/evaluation.js";
import { T, dfn, h } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { CLIP, DOCX_LOT, refTokens, runBleu } from "./data.js";

export function buildCyu(body, env) {
  const { choice } = env.ctx.sections;
  const cand = evalTokens(CLIP.cand);
  const refs = refTokens(CLIP.refs);
  choice(body, {
    q: `<strong>1. Concept.</strong> Why does ${dfn("bleu", "BLEU")} ${dfn("clipping", "clip")} the count of each candidate n-gram?`,
    options: [
      { text: "To make the score faster to compute." },
      { text: `So that repeating a word cannot earn extra credit. Without clipping, "${CLIP.cand}" would score ${fmt(naivePrecision(cand, refs, 1), 4)}; with clipping it scores ${fmt(modifiedPrecision(cand, refs, 1), 4)}.`, ok: true },
      { text: "To remove punctuation from the candidate before counting." },
    ],
    why: "Clipping caps the credit for each n-gram at the number of times it occurs in the reference, so spamming a common word does not help.",
  });

  const [c, r] = [3, 4];
  const num = h("div", { class: "cyu-num" }, h("p", { html: `<strong>2. Numbers.</strong> A candidate has c = ${c} words and the reference has r = ${r} words. Compute the ${dfn("brevity penalty")}.` }));
  body.append(num);
  env.ctx.sections.checker(num, {
    label: "Brevity penalty (1 number)",
    expected: () => brevityPenalty(c, r),
    steps: [{ text: `The candidate is shorter (${c} &lt; ${r}), so BP = e<sup>1 − r/c</sup>.` }, { text: "Substitute.", tex: T`\mathrm{BP}=e^{1-${r}/${c}}=${fmt(brevityPenalty(c, r), 4)}` }],
  });

  const p = runBleu(DOCX_LOT).orders.map((o) => o.p);
  choice(body, {
    q: `<strong>3. What breaks if…</strong> BLEU used the arithmetic mean of the precisions instead of the ${dfn("geometric mean")}?`,
    options: [
      { text: "Nothing: the two means are always equal." },
      { text: `A candidate with no matching 4-gram would still score well. For P<sub>1..4</sub> = ${p.map((x) => fmt(x, 4)).join(", ")} the arithmetic mean is ${fmt(arithmeticMean(p), 4)}, but the geometric mean is ${fmt(geometricMean(p), 4)}.`, ok: true },
      { text: "The brevity penalty would stop working." },
    ],
    why: "The geometric mean is dragged to 0 by any zero precision, so BLEU insists that every n-gram order has some matches.",
  });
}
