// 9.1.3 Privacy and data governance: leak points, k-anonymity, Laplace noise scale, governance rules.
import { fmt } from "../ui/format.js";
import { privacyFacts, privacyFigure } from "../units/u9/figures/ethics.js";
import { examFrom, join, mountSubject, theoryPart } from "../units/u9/kit.js";
import { oldTheory } from "../units/u9/parts.js";
import { subject } from "../units/u9/text/u9-1-3.js";

export const css = true;

export function mount(root, ctx) {
  const f = privacyFacts();
  const [e0, e1] = f.epsilons;
  const [s0, s1] = f.scales;
  const points = {
    2: () => [
      "A release is k-anonymous if every record shares its quasi-identifiers (age band, postcode) with at least k - 1 others.",
      `Six records in groups of ${join(f.before.map(String))} give k = min(${f.before.join(", ")}) = ${fmt(f.kBefore, 0)}: one person is unique.`,
      `Merging the single record into the pair gives groups ${join(f.after.map(String))}: k = ${fmt(f.kAfter, 0)}.`,
    ],
    3: () => [
      "Differential privacy adds noise so the result barely changes if one person joins or leaves.",
      "A count changes by at most 1 per person, so Laplace noise has scale sensitivity / ε.",
      `ε = ${fmt(e0, 1)} gives scale ${fmt(s0, 0)} and ε = ${fmt(e1, 0)} gives scale ${fmt(s1, 0)}.`,
      "Smaller ε means more noise and more privacy.",
    ],
  };
  const live = {
    0: {
      0: () => ({
        answer: `k = min(${f.before.join(", ")}) = ${fmt(f.kBefore, 0)}. The single record is unique, so that person can be re-identified.`,
        check: { label: "k (1 number)", expected: f.kBefore, steps: ["k is the size of the smallest group."] },
      }),
      1: () => ({ answer: `Widen both columns (age band and postcode) of the single record and the pair, so all three share one value. The groups become ${join(f.after.map(String))}, so k = ${fmt(f.kAfter, 0)}.` }),
    },
    1: {
      2: () => ({
        answer: `Sensitivity of a count is ${fmt(f.sensitivity, 0)}, so the scale = ${fmt(f.sensitivity, 0)} / ${fmt(e0, 1)} = ${fmt(s0, 0)}.`,
        check: { label: `Noise scale for ε = ${fmt(e0, 1)} (1 number)`, expected: s0, steps: ["Scale = sensitivity / ε."] },
      }),
    },
  };
  mountSubject(root, ctx, subject, "Private data leaks through prompts, models and logs. Count the smallest group to test anonymity, add noise to protect a count, and keep confidential data out of public tools.", [theoryPart(oldTheory(subject), privacyFigure, { points }), examFrom(subject, live)]);
}
