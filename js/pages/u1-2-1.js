// 1.2.1 Tokenization: levels and counts as figures, a counting stepper, and the old token-statistics exam problems.
import { ruleTokenize, whitespaceTokenize } from "../core/preprocessing.js";
import { fmt } from "../ui/format.js";
import { textStats } from "../modules/preprocessing/calc.js";

export { glossary } from "../modules/preprocessing/content.js";
import { COUNT_TEXT, LEVEL_TEXT, tokenFacts, tokenFigure, tokenSteps } from "../units/u1/figures/tokens.js";
import { steppedFigure } from "../units/u1/figures/rows.js";
import { examCards } from "../units/u1/parts.js";
import { int, mountSubject, stepPart, theoryPart } from "../units/u1/kit.js";
import { DEFAULT_SENTENCE } from "../modules/preprocessing/data.js";
import { subject } from "../units/u1/text/u1-2-1.js";

export const css = true;

export function mount(root, ctx) {
  const f = tokenFacts();
  const ws = whitespaceTokenize(LEVEL_TEXT);
  const rule = ruleTokenize(LEVEL_TEXT);
  const st = textStats(COUNT_TEXT).words;
  const dotless = rule.filter((t) => /\w/.test(t));
  const points = {
    1: () => [
      `Splitting at spaces keeps the dot glued on: ${LEVEL_TEXT} gives ${ws.join(", ")} with ${int(ws.length)} tokens.`,
      `A rule tokenizer splits punctuation off and gives ${dotless.join(", ")} and the dot, ${int(rule.length)} tokens.`,
      "Another common convention drops the dot and writes [I] [love] [NLP].",
      "Say which convention you use.",
    ],
    2: () => [
      "Rules must decide: is don't one token or two? Is well-known one? What of U.S.A. or an email address?",
      `The rule tokenizer on this site keeps don't and well-known whole but splits U.S.A. into ${int(f.usa)} tokens.`,
      "Any choice is a convention, so state it.",
    ],
    3: () => [
      "Tokens are all the words; types are the distinct words.",
      `${COUNT_TEXT} has ${int(st.tokens)} tokens and ${int(st.types)} types: ${f.types.join(", ")}.`,
      `A text of n tokens has n − 1 neighbouring pairs (bigrams) and n − 2 triples (trigrams): ${int(st.bigrams)} and ${int(st.trigrams)} here.`,
    ],
    4: () => [
      `Dividing types by tokens gives the type-token ratio: ${int(st.types)} / ${int(st.tokens)} = ${fmt(st.ttr, 2)} here.`,
      "A low ratio means much repetition.",
      "Lower-case first, or The and the count as two types.",
    ],
  };
  const steps = tokenSteps();
  mountSubject(root, ctx, subject, "A token is the unit a model reads. The unit you pick fixes the vocabulary, the sequence length and every count built on top.", [
    theoryPart(subject, tokenFigure, {
      points,
      pitfalls: { 0: { 0: () => `${DEFAULT_SENTENCE} has ${int(f.practice.words.tokens)} words but ${int(f.practice.all.tokens)} tokens if the full stop counts. State whether punctuation counts.` } },
    }),
    stepPart("step", steppedFigure(tokenSteps), steps),
    examCards(["pb-preprocessing-04", "var-preprocessing-2"]),
  ]);
}
