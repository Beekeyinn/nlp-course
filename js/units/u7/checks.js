// Check questions for Unit 7: text-file choices -> ctx.check specs; computed answers become live checkers or live-worded choices.
import { fmt } from "../../ui/format.js";
import { plain, int } from "../u1/kit.js";
import { classFacts, qaFacts, sumText } from "./figures/apps.js";
import { devaFacts } from "./figures/deva.js";
import { multiFacts, transferFacts } from "./figures/multi.js";
import { bleuOf, jointGoalAccuracy, languageShares, retention, slotAccuracy, transferGap } from "./compute.js";
import { subject as mt } from "./text/u7-1-3.js";

const choice = ({ q, options, answer, why }) => ({ type: "choice", q, options: options.map((text, i) => ({ text, ok: i === answer })), why });
const withWhy = (q, why, options = q.options) => choice({ ...q, options, why });

// topic -> { question index: (textQuestion) => spec }. A computed number is typed into a checker; a computed choice is worded live.
const LIVE = {
  "7.1": {
    0() {
      const f = classFacts();
      return {
        type: "checker",
        label: `A linear sentiment model has weights ${f.words.map(([w, v]) => `${w} ${v < 0 ? "−" : "+"}${fmt(Math.abs(v), 1)}`).join(", ")}, bias 0. A review contains all three words. What is P(positive) with a sigmoid? (1 number)`,
        expected: f.p,
        tol: 0.005,
        steps: [`z = ${sumText(f.words)} = ${fmt(f.z, 1)}.`, `P = 1 / (1 + e to the power −${fmt(f.z, 1)}) = ${fmt(f.p, 4)}.`],
      };
    },
    2() {
      const { pred, gold, match: m } = qaFacts();
      return {
        type: "checker",
        label: `Gold answer: ${gold}. Predicted answer: ${pred}. What are the exact match and the token F1? (2 numbers)`,
        expected: [m.em, m.f1],
        tol: 0.005,
        steps: [`The strings differ, so EM = ${int(m.em)}.`, `Precision = ${int(m.common)}/${int(m.predLen)}, recall = ${int(m.common)}/${int(m.goldLen)}, F1 = ${fmt(m.f1, 4)}.`],
      };
    },
    3(q) {
      const { tokens, starts, ends, best } = qaFacts();
      const [a, b] = [3, 4]; // 8849 and metres
      const span = (i, j) => fmt(starts[i] + ends[j], 1);
      const options = [`${tokens[b]}, ${span(b, b)}`, `${tokens[a]}, ${span(a, a)}`, `${tokens[a]} ${tokens[b]}, ${span(a, b)}`, `${tokens[b]} ${tokens[a]}, ${fmt(best.score, 1)}`];
      return withWhy(q, `Legal spans have the start at or before the end. ${tokens[a]}..${tokens[b]} = ${fmt(starts[a], 1)} + ${fmt(ends[b], 1)} = ${span(a, b)}, which beats ${tokens[a]}..${tokens[a]} = ${span(a, a)} and ${tokens[b]}..${tokens[b]} = ${span(b, b)}. The last option has the start after the end, which is not allowed.`, options);
    },
    4() {
      const slots = 3;
      const per = [3, 2, 3, 3];
      return {
        type: "checker",
        label: `A restaurant bot has ${int(slots)} slots. Over ${int(per.length)} turns the numbers of correct slots are ${per.join(", ")}. What are the slot accuracy and the joint goal accuracy? (2 numbers)`,
        expected: [slotAccuracy(per, slots), jointGoalAccuracy(per, slots)],
        tol: 0.005,
        steps: [`Slot accuracy = ${per.join(" + ")} over ${int(per.length * slots)} slots.`, `Joint goal accuracy counts only turns with all ${int(slots)} correct.`],
      };
    },
    5() {
      const b = mt.data.bleu;
      const r = bleuOf(b.candidate, b.reference, { maxN: 2 });
      return {
        type: "checker",
        label: `Candidate: ${b.candidate}. Reference: ${b.reference}. What is BLEU-2 (no smoothing)? (1 number)`,
        expected: r.bleu,
        tol: 0.002,
        steps: [`P1 = ${int(r.orders[0].clipped)}/${int(r.orders[0].total)}, P2 = ${int(r.orders[1].clipped)}/${int(r.orders[1].total)}, BP = ${plain(r.bp)} because c = r = ${int(r.c)}.`, `BLEU-2 = sqrt(${plain(r.orders[0].p)} × ${plain(r.orders[1].p)}).`],
      };
    },
  },
  "7.2": {
    0(q) {
      const { nepal: n } = devaFacts();
      const options = [`${int(n.codePoints)} code points, ${int(n.clusters)} clusters, ${int(n.bytes)} bytes`, `${int(n.clusters)} code points, ${int(n.codePoints)} clusters, ${int(n.bytes)} bytes`, `${int(n.codePoints)} code points, ${int(n.codePoints)} clusters, ${int(n.codePoints)} bytes`, `${int(n.clusters)} code points, ${int(n.clusters)} clusters, ${int(n.clusters * 3)} bytes`];
      return withWhy(q, `Each code point is a card and the reader sees ${int(n.clusters)} clusters; each Devanagari code point is 3 bytes in UTF-8, so ${int(n.codePoints)} × 3 = ${int(n.bytes)}.`, options);
    },
    1() {
      const f = devaFacts();
      return {
        type: "checker",
        label: `The sentence ${f.sentence.text} has ${int(f.devCodePoints)} Devanagari code points and ${int(f.spaces)} spaces. How many UTF-8 bytes is it? (1 number)`,
        expected: f.sentence.bytes,
        steps: [`${int(f.devCodePoints)} × ${int(f.bytesPer)} = ${int(f.devCodePoints * f.bytesPer)} for the letters.`, `Add ${int(f.spaces)} spaces at 1 byte each.`],
      };
    },
    2(q) {
      const f = devaFacts();
      return withWhy({ ...q, q: `A byte-level BPE trained only on English text is given the Nepali sentence above. Why does it return about ${fmt(f.fert.neEn, 0)} tokens per word?` }, `The learned merges come from English bytes. The Devanagari bytes are never merged, so the sentence stays at ${int(f.tok.neEn)} tokens for ${int(f.sentence.words)} words: fertility ${fmt(f.fert.neEn, 0)}.`);
    },
    3() {
      const f = multiFacts();
      return {
        type: "checker",
        label: `A multilingual model sees ${f.sizes.map(int).join(", ")} units of data in three languages. With sampling exponent ${fmt(f.a1, 1)}, what share does the smallest language get? (1 number)`,
        expected: languageShares(f.sizes, f.a1).at(-1),
        tol: 0.002,
        steps: [`p = ${f.raw.map((q) => fmt(q, 2)).join(", ")}; raise each to the power ${fmt(f.a1, 1)}.`, "Divide the smallest by the sum of the three."],
      };
    },
    4() {
      const f = transferFacts();
      const [n, e] = [f.acc.Nepali, f.src];
      return {
        type: "checker",
        label: `After English fine-tuning, accuracy is English ${fmt(e, 2)} and Nepali ${fmt(n, 2)}. What are the gap and the retention for Nepali? (2 numbers)`,
        expected: [transferGap(e, n), retention(e, n)],
        tol: 0.005,
        steps: [`Gap = ${fmt(e, 2)} − ${fmt(n, 2)}.`, `Retention = ${fmt(n, 2)} / ${fmt(e, 2)}.`],
      };
    },
  },
};

/** Questions of a topic's Check: the text file's choices, with computed ones swapped for live checkers or live wording. */
export const checkQuestions = (check) => check.questions.map((q, i) => LIVE[check.topic]?.[i]?.(q) ?? choice(q));
