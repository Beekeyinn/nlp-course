// 1.4.3 Rule-based systems and their limits: rules run live in the figure; trainer answer authored from the beats.
import { esc } from "../ui/dom.js";
import { rulesFacts, rulesFigure } from "../units/u1/figures/rules.js";
import { trainerPart } from "../units/u1/parts.js";
import { int, mountSubject, theoryPart } from "../units/u1/kit.js";
import { subject } from "../units/u1/text/u1-4-3.js";

export const css = true;

const PROMPT = "Explain rule-based NLP systems. Give two examples, state their strengths and limitations, and say why statistical methods took over open-ended tasks. (10 marks)";

export function mount(root, ctx) {
  const f = rulesFacts();
  const modelAnswer = [
    { part: "Definition", marks: 2, text: "A rule-based system processes language with manually defined rules. Each rule is an IF condition on the text and a THEN action, and the system applies the rules in order." },
    {
      part: "Examples",
      marks: 2,
      text: `If a word ends in s, classify it as plural. If a sentence contains hello or hi, classify it as a greeting. A regular expression for a date such as ${f.dateOk} is a rule over characters, and ELIZA replied to I am X with How long have you been X? by pattern matching.`,
    },
    { part: "Strengths", marks: 2, text: "Rules are easy to interpret, need no training data, can be patched directly and suit narrow, well-defined domains such as dates, ids and form checks." },
    {
      part: "Limitations",
      marks: 3,
      text: `Rules break on cases their author did not foresee. The rule if good then positive gets ${int(f.wrong)} of ${int(f.n)} test sentences wrong and misses ${int(f.silent)} more, so each exception needs another rule, rules begin to conflict and each language needs its own set. They also struggle with ambiguity (friendly ends in ly but is not an adverb), slang and mixed-language text.`,
    },
    { part: "Conclusion", marks: 1, text: "Statistical and neural models learn patterns from large corpora, adapt to new data and handle ambiguity through probabilities, so they took over open-ended tasks. Rules remain for narrow, regular tasks, often combined with a learned model." },
  ];
  mountSubject(root, ctx, subject, "A rule is an IF and a THEN written by hand. Rules are readable and need no data, but each new case needs a new rule, so coverage is the limit.", [
    theoryPart(subject, rulesFigure),
    trainerPart({ prompt: PROMPT, modelAnswer, mistakes: subject.theory.flatMap((t) => t.pitfalls ?? []).map((p) => esc(`${p.lead} ${p.text}`)) }),
  ]);
}
