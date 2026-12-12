// Check your understanding: one conceptual, one numeric with live checker, one "what breaks if".
import { angleDeg, cosine, dot, norm, scaleVec, softplus } from "../../core/embeddings.js";
import { dfn, h } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";

export function buildCyu(body, env) {
  const { choice } = env.ctx.sections;
  const a = [1, 2];
  const bStretched = scaleVec(a, 3);
  choice(body, {
    q: `<strong>1. Concept.</strong> Why does ${dfn("cosine similarity")} give the same value when one vector is stretched?`,
    options: [
      { text: "It only reads the first coordinate of each vector." },
      { text: `It divides by both lengths, so only the angle is left. For example cos([1, 2], [3, 6]) = ${fmt(cosine(a, bStretched), 4)}, the same as cos([1, 2], [1, 2]).`, ok: true },
      { text: "It shrinks the longer vector to zero length before comparing." },
    ],
    why: "The lengths cancel in the denominator, so scaling a vector changes the dot product and the length by the same factor.",
  });

  const p = [3, 0];
  const q = [4, 4];
  const num = h("div", { class: "cyu-num" }, h("p", { html: `<strong>2. Numbers.</strong> p = [${p.join(", ")}] and q = [${q.join(", ")}]. Compute the cosine similarity.` }));
  body.append(num);
  env.ctx.sections.checker(num, {
    label: "Cosine similarity (1 number)",
    expected: () => cosine(p, q),
    steps: [
      { text: `p·q = ${fmt(dot(p, q), 4)}.` },
      { text: `|p| = ${fmt(norm(p), 4)}, |q| = ${fmt(norm(q), 4)}.` },
      { text: `Divide: ${fmt(dot(p, q), 4)} ÷ (${fmt(norm(p), 4)} × ${fmt(norm(q), 4)}) = ${fmt(cosine(p, q), 4)}. The angle is ${fmt(angleDeg(p, q), 1)} degrees.` },
    ],
  });

  choice(body, {
    q: `<strong>3. What breaks if…</strong> ${dfn("negative sampling")} is removed and only true (word, context) pairs are used?`,
    options: [
      { text: "Nothing changes: negatives only make training faster." },
      { text: `The loss is smallest when every score is huge: with score 10 the loss is only ${fmt(softplus(-10), 5)}. All vectors drift the same way and nothing separates real neighbours from random words.`, ok: true },
      { text: "The vectors become one-hot." },
    ],
    why: "Without negatives nothing pushes unrelated words apart, so the cheapest solution is to make every dot product large.",
  });
}
