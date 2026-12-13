// 5.3.2 figure: alignment. Reward-model sigmoid and the KL-penalised objective, computed by js/core/foundation.js.
import { klObjective, preferenceLoss, preferenceProb, sigmoid } from "../../../core/foundation.js";
import { fmt } from "../../../ui/format.js";
import { s } from "../../../ui/dom.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { subject } from "../text/u5-3-2.js";
import { frame, svgRoot } from "./common.js";

const D = subject.data;
const [XMIN, XMAX] = [-6, 6];

export function alignFacts() {
  const gap = D.rewards.a - D.rewards.b;
  return { gap, p: preferenceProb(D.rewards.a, D.rewards.b), loss: preferenceLoss(D.rewards.a, D.rewards.b), obj: klObjective({ reward: D.kl.reward, beta: D.kl.beta, kl: D.kl.kl }) };
}

// Sigmoid of the score gap: the gap of the example is marked and its probability read off the vertical axis.
function sigmoidSvg(ctx, info, f) {
  const [W, L, R, T, B] = [420, 56, 404, 16, 196];
  const [X, Y] = [(g) => L + ((g - XMIN) / (XMAX - XMIN)) * (R - L), (p) => B - p * (B - T)];
  const svg = svgRoot(W, 250, `Sigmoid of the score gap. A gap of ${fmt(f.gap, 1)} gives P(a preferred) = ${fmt(f.p, 4)}.`);
  svg.append(s("line", { x1: L, y1: B, x2: R, y2: B, class: "u5-axis" }), s("line", { x1: L, y1: T, x2: L, y2: B, class: "u5-axis" }));
  [XMIN, 0, XMAX].forEach((g) => svg.append(s("text", { x: X(g), y: B + 16, "text-anchor": "middle", class: "u5-sub" }, String(g))));
  [0, 0.5, 1].forEach((p) => svg.append(s("text", { x: L - 6, y: Y(p) + 4, "text-anchor": "end", class: "u5-sub" }, String(p))));
  svg.append(s("text", { x: (L + R) / 2, y: B + 36, "text-anchor": "middle", class: "u5-sub" }, "score gap r_a − r_b"));
  const pts = Array.from({ length: 49 }, (_, i) => XMIN + (i * (XMAX - XMIN)) / 48).map((g) => `${X(g).toFixed(1)},${Y(sigmoid(g)).toFixed(1)}`);
  const curve = s("polyline", { points: pts.join(" "), class: "u5-curve" });
  const [gx, gy] = [X(f.gap), Y(f.p)];
  const mark = s("g", { class: "u5-g u5-mark", "data-hue": "train" }, s("line", { x1: gx, y1: B, x2: gx, y2: gy }), s("line", { x1: L, y1: gy, x2: gx, y2: gy }), s("circle", { cx: gx, cy: gy, r: 5 }));
  svg.append(curve, mark, s("text", { x: gx + 8, y: gy + 18, class: "u5-t" }, `gap ${fmt(f.gap, 1)}: P = ${fmt(f.p, 4)}`));
  if (info.animate) {
    info.later(() => {
      ctx.motion.draw(curve, { dur: 520 });
      ctx.motion.animate(mark, [{ opacity: 0, transform: "scale(0.6)" }], { dur: 320, delay: 520 });
    });
  }
  return frame("Reward model: sigmoid of the score gap", svg);
}

/** states for beats 0..5. */
export function alignStates() {
  const f = alignFacts();
  const step = (t, sub, cls = "is-on") => ({ t, sub, cls, hue: "train" });
  const penalty = D.kl.beta * D.kl.kl;
  return [
    {
      rows: [
        { label: "Goals", chips: ["helpful", "honest", "harmless"].map((t) => ({ t, cls: "is-win" })) },
        { label: "Steering", chips: [{ t: "instruction-tuned model", cls: "is-on" }, { t: "human preferences", sub: "steer it", cls: "is-new" }] },
      ],
    },
    {
      rows: [
        { label: "Step 1", chips: [step("good demonstrations", "input"), step("SFT model", "supervised fine-tuning", "is-win")] },
        { label: "Step 2", chips: [step("ranked answer pairs", "human rankings"), step("reward model", "scores an answer", "is-win")] },
        { label: "Step 3", chips: [step("policy updated with RL", "raises the reward"), step("stays close to the step-1 model", "KL penalty", "is-win")] },
      ],
    },
    {
      legend: [{ t: "chosen gap", hue: "train" }],
      rows: [
        { chips: [{ t: `answer a: reward ${fmt(D.rewards.a, 1)}`, cls: "is-win" }, { t: `answer b: reward ${fmt(D.rewards.b, 1)}`, cls: "is-on" }, { t: `gap ${fmt(f.gap, 1)}`, sub: `P(a preferred) = ${fmt(f.p, 4)}`, cls: "is-new" }] },
        { el: (ctx, info) => sigmoidSvg(ctx, info, f) },
      ],
      note: `Reward-model loss on this pair: −ln ${fmt(f.p, 4)} = ${fmt(f.loss, 4)}.`,
    },
    {
      rows: [
        {
          label: `reward ${fmt(D.kl.reward, 1)}, β = ${fmt(D.kl.beta, 1)}, KL = ${fmt(D.kl.kl, 0)}`,
          bars: [
            { id: "reward", label: "Reward", value: D.kl.reward, max: D.kl.reward, text: fmt(D.kl.reward, 1), fmt: (x) => fmt(x, 1) },
            { id: "pen", label: "Penalty β × KL (drift from the reference)", value: penalty, max: D.kl.reward, text: fmt(penalty, 1), fmt: (x) => fmt(x, 1) },
            { id: "obj", label: "Objective: reward − penalty", value: f.obj, max: D.kl.reward, text: fmt(f.obj, 1), fmt: (x) => fmt(x, 1) },
          ],
        },
      ],
      note: "Subtract the penalty from the reward.",
    },
    {
      rows: [
        { label: "RLHF", chips: [step("SFT", "step 1"), step("reward model", "step 2"), step("RL loop", "step 3")] },
        { label: "DPO: same preference pairs, one training step", chips: [step("preference pairs", "input"), step("train the model directly", "no reward model, no RL loop", "is-win")] },
        { label: "Constitutional AI", chips: [step("written principles", "guide"), step("AI feedback", "replaces some human labels", "is-win")] },
      ],
    },
    {
      rows: [{ label: "Limits", chips: ["annotator bias", "sycophancy", "alignment tax", "still hallucinates"].map((t) => ({ t, cls: "is-miss" })) }],
    },
  ];
}

export const alignFigure = rowsFigure(() => alignStates());
