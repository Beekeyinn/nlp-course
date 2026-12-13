// 1.4.2 NER and WSD: BIO strip and simplified Lesk drawn from js/core/wsd.js; exam items answered from the same data.
import { bioEntities, contextWords, lesk } from "../core/wsd.js";
import { nerFacts, nerFigure, nerSteps } from "../units/u1/figures/ner.js";
import { steppedFigure } from "../units/u1/figures/rows.js";
import { examItem } from "../units/u1/parts.js";
import { examPart, int, join, mountSubject, stepPart, theoryPart } from "../units/u1/kit.js";
import { subject } from "../units/u1/text/u1-4-2.js";

export { glossary } from "../modules/preprocessing/content.js";

export const css = true;

const D = subject.data;
const [APPLE, SUNDAR] = D.bio.examples;
const [S1, S2] = D.lesk.senses;

export function mount(root, ctx) {
  const f = nerFacts();
  const a = f.apple;
  const { plain, stemmed } = f.dep;
  const [dep, river] = D.lesk.examples;
  const sd = bioEntities(SUNDAR.tokens, SUNDAR.tags);
  const outside = SUNDAR.tokens.filter((_, i) => SUNDAR.tags[i] === "O");
  const rc = contextWords(river.sentence, river.target, D.lesk.stopWords);
  const rl = lesk(rc, D.lesk.senses);
  const shared = (r, s) => join(r.overlap[s.id]);
  const count = (r, s) => int(r.scores[s.id]);

  const points = {
    2: () => [
      `${APPLE.sentence.replace(/ \.$/, ".")} tokenizes into ${int(a.n)} tokens: ${APPLE.tags.join(" ")}.`,
      `There are ${int(a.counts.B)} B tags, so ${int(a.counts.B)} entities, and ${int(a.counts.I)} I tags.`,
      "Entities are read off by joining each B with the I tags after it.",
    ],
    6: () => [
      `Context of ${dep.sentence.replace(/\.$/, "")}: ${f.dep.context.join(", ")}.`,
      `Gloss 1 (${S1.gloss}) shares ${shared(plain, S1)}: score ${count(plain, S1)}.`,
      `Gloss 2 (${S2.gloss}) shares ${plain.overlap[S2.id].length ? shared(plain, S2) : "nothing"}: score ${count(plain, S2)}, so sense 1 wins.`,
      `A stemmer would also match deposited with deposits, giving ${count(stemmed, S1)}.`,
    ],
  };

  const bio = (el, c) =>
    examItem(c, el, {
      prompt: subject.exam[0].prompt,
      parts: subject.exam[0].parts.map((p, i) => ({
        ...p,
        answer: [SUNDAR.tokens.map((t, k) => `${t} ${SUNDAR.tags[k]}`).join("; "), `${int(sd.entities.length)} entities (one per B tag: ${sd.entities.map((e) => e.type).join(", ")}). ${int(sd.counts.O)} tokens are O: ${join(outside)}.`, p.answer][i],
        check: i === 1 ? { label: "Number of entities, then number of O tokens (2 numbers)", expected: [sd.entities.length, sd.counts.O], steps: ["Count the B tags: one per entity.", "Count the tokens tagged O, including the full stop."] } : null,
      })),
    });

  const wsd = (el, c) =>
    examItem(c, el, {
      prompt: subject.exam[1].prompt,
      parts: subject.exam[1].parts.map((p, i) => ({
        ...p,
        answer: [
          `${rc.join(", ")} (${int(rc.length)} words)`,
          `Sense 1 shares ${shared(rl, S1)}: overlap ${count(rl, S1)}. Sense 2 shares ${shared(rl, S2)}: overlap ${count(rl, S2)}.`,
          `Sense 1 (financial), since ${count(rl, S1)} is larger than ${count(rl, S2)}. Weaknesses: glosses are short, so overlaps are small or tied; exact matching misses word forms; word order and deeper context are ignored.`,
        ][i],
        check: i === 1 ? { label: "Overlap of sense 1, then of sense 2 (2 numbers)", expected: [rl.scores[S1.id], rl.scores[S2.id]], steps: ["Compare each gloss with the context words.", "Count the words they share, one count per sense."] } : null,
      })),
    });

  mountSubject(root, ctx, subject, "NER finds and types the names in text, one BIO tag per word. WSD picks the intended sense of a word, and simplified Lesk does it by counting shared words with the gloss.", [
    theoryPart(subject, nerFigure, {
      points,
      pitfalls: { 2: { 0: () => `The number of entities equals the number of B tags, not the number of non-O tokens. In the worked example that is ${int(a.entities.length)} entities from ${int(a.nonO)} non-O tokens.` } },
    }),
    stepPart("step", steppedFigure(nerSteps), nerSteps()),
    examPart(bio, wsd),
  ]);
}
