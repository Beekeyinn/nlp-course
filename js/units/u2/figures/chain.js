// Probability chain row: one chip per pair probability, the running product ticking down, then (optionally) the N-th root.
// End state drawn at once; with motion each factor arrives, the product ticks, and the root step comes last.
import { h } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { perplexity } from "../../../core/ngram.js";
import { chipEl } from "../../u1/figures/rows.js";
import { playSeq, popIn } from "./slide.js";

const f4 = (x) => fmt(x, 4);

/**
 * chainRow({ factors: [{ t, p }], upTo?: "factors" | "product" | "root", root?: bool }) -> row.el builder.
 * t: label such as "P(like | I)". upTo limits the stages drawn (steps). root: also draw the N-th root and PP.
 */
export const chainRow = ({ factors, upTo = "root", root = true }) => (ctx, info) => {
  const stage = { factors: 0, product: 1, root: 2 }[upTo];
  const N = factors.length;
  const partial = factors.map((_, i) => factors.slice(0, i + 1).reduce((a, f) => a * f.p, 1));
  const prob = partial[N - 1] ?? 0;
  const pp = perplexity(factors.map((f) => f.p));
  const fchips = factors.map((f) => chipEl({ t: f.t, sub: f4(f.p), hue: "prob", cls: f.p === 0 ? "is-miss" : "" }));
  const pchips = partial.map((v) => chipEl({ t: "×", sub: f4(v), hue: "prob", cls: v === 0 ? "is-miss" : "" }));
  const rows = [h("div", { class: "u2-chain-row" }, h("p", { class: "u1-rl" }, "Pair probabilities"), h("div", { class: "u1-chips" }, ...fchips))];
  if (stage >= 1) rows.push(h("div", { class: "u2-chain-row" }, h("p", { class: "u1-rl" }, "Running product"), h("div", { class: "u1-chips" }, ...pchips)));
  let ppEl = null;
  let rootRow = null;
  if (stage >= 2 && root) {
    ppEl = h("b", { class: "u2-n" }, f4(pp));
    rootRow = h("div", { class: "u2-chain-row u2-root" }, h("p", { class: "u1-rl" }, `Take the ${fmt(N, 0)}-th root of the inverse`), h("p", { class: "u2-count" }, `PP = ${f4(prob)}`, h("sup", {}, `−1/${fmt(N, 0)}`), " = ", ppEl));
    rows.push(rootRow);
  }
  const el = h("div", { class: "u2-chain" }, ...rows);

  if (info.animate && ctx.motion.live()) {
    info.later(() => {
      [...fchips, ...(stage >= 1 ? pchips : [])].forEach((c) => c.classList.add("is-pending"));
      rootRow?.classList.add("is-pending");
      const fns = factors.map((_, i) => () => {
        fchips[i].classList.remove("is-pending");
        popIn(ctx, fchips[i]);
        if (stage >= 1) {
          pchips[i].classList.remove("is-pending");
          popIn(ctx, pchips[i], 80);
        }
      });
      if (rootRow) {
        fns.push(() => {
          rootRow.classList.remove("is-pending");
          popIn(ctx, rootRow);
          ctx.motion.tween(ppEl, 1, pp, { dur: "--dur-beat", fmt: f4 });
        });
      }
      playSeq(el, fns, Math.min(420, 3200 / fns.length));
    });
  }
  return el;
};
