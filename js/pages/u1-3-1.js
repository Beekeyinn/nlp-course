// 1.3.1 Part-of-speech tagging: tagged sentence, tag set, rules, HMM and the two-path worked example; exam from the old noun and verb problems.
import { fmt } from "../ui/format.js";
import { posFigure, SAMPLE_TAGS, workedPaths } from "../units/u1/figures/pos.js";
import { examCards } from "../units/u1/parts.js";
import { mountSubject, plain, theoryPart } from "../units/u1/kit.js";
import { subject } from "../units/u1/text/u1-3-1.js";

export { glossary } from "../modules/preprocessing/content.js";

export const css = true;

export function mount(root, ctx) {
  const [verb, noun] = workedPaths();
  const product = (p) => `${p.factors.map((f) => plain(f.v)).join(" × ")} = ${fmt(p.product, 4)}`;
  const points = {
    0: () => [
      "POS tagging labels every word with its grammatical category, using both the word and its context.",
      `The quick brown fox sentence gets ${SAMPLE_TAGS.join(", ")}.`,
      "Tags feed NER, parsing, translation, question answering and word sense disambiguation.",
    ],
    5: () => [
      `With the toy tables, they can fish as ${verb.tags.join(", ")} scores ${product(verb)}.`,
      `Changing fish to ${noun.tags.at(-1)} scores ${product(noun)}, so the ${verb.product > noun.product ? "verb" : "noun"} reading wins.`,
      "The coarse set has no MD, so can is VB.",
    ],
  };
  mountSubject(root, ctx, subject, "A tagger gives each word its grammatical category from the word and its neighbours. An HMM picks the tag chain with the highest joint probability.", [
    theoryPart(subject, posFigure, { points }),
    examCards(["pb-preprocessing-03", "var-preprocessing-1"]),
  ]);
}
