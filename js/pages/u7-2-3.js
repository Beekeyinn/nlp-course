// 7.2.3 Nepali and Indic NLP, Devanagari tokenisation: code points, clusters and bytes; NFC; the cost of a byte-level tokenizer.
import { codePoints, graphemeFallback } from "../core/preprocessing.js";
import { fmt } from "../ui/format.js";
import { devaFacts, devaFigure, devaStepFigure, devaSteps } from "../units/u7/figures/deva.js";
import { examItem, oldTheory } from "../units/u7/parts.js";
import { examPart, int, mountSubject, stepPart } from "../units/u1/kit.js";
import { legacyTheory } from "../units/u6/kit.js";
import { subject } from "../units/u7/text/u7-2-3.js";

export const css = true;

const chars = (t) => codePoints(t).map((c) => c.char).join(", ");
const letters = (t) => graphemeFallback(t).join(", ");

export function mount(root, ctx) {
  const f = devaFacts();
  const { nepal, sundar, nepalko, sentence: s } = f;
  const nfc = codePoints("क़".normalize("NFC")).map((c) => c.hex);
  const points = {
    0: () => ["A Devanagari letter is often several code points: a consonant, a vowel sign, a virama.", "One grapheme cluster is what a reader sees as one letter.", `In UTF-8 each Devanagari code point costs ${int(f.bytesPer)} bytes and a space 1; this is a property of UTF-8, not of the language.`, "A byte-level tokenizer must first merge those bytes back."],
    1: () => [`${nepal.text} is ${chars(nepal.text)}: ${int(nepal.codePoints)} code points, but the reader sees ${int(nepal.clusters)} letters, ${letters(nepal.text)}.`, `In UTF-8 it takes ${int(nepal.bytes)} bytes.`, `${sundar.text} gives ${int(sundar.codePoints)} code points, ${int(sundar.clusters)} clusters and ${int(sundar.bytes)} bytes; ${nepalko.text} gives ${int(nepalko.codePoints)}, ${int(nepalko.clusters)} and ${int(nepalko.bytes)}.`, "Always say whether you count code points, clusters or bytes."],
    2: () => ["A vowel sign such as े or ा is its own code point but attaches to the consonant before it.", `The virama ् (U+094D) joins two consonants into a conjunct: न + ् + द gives न्द in ${sundar.text}.`, `A grapheme-aware splitter keeps both together, so ${sundar.text} is ${int(sundar.clusters)} clusters: ${letters(sundar.text)}.`],
    3: () => ["The same letter can be stored in more than one way.", `Unicode NFC turns the precomposed letter U+0958 into ${nfc[0]} followed by the nukta ${nfc[1]}.`, "The danda । (U+0964) ends a sentence, and Devanagari digits ० to ९ sit at U+0966 to U+096F, so digits such as २०८२ need mapping.", "Apply NFC first, then split."],
    4: () => [`The sentence ${s.text} has ${int(s.words)} words and ${int(f.devCodePoints)} Devanagari code points, so ${int(f.devCodePoints * f.bytesPer)} bytes.`, `A byte-level BPE trained on English alone has no Devanagari merges, so it returns ${int(f.tok.neEn)} tokens: fertility ${fmt(f.fert.neEn, 0)} per word.`, `A ${int(f.enWords)}-word English sentence has fertility ${fmt(f.fert.enEn, 0)} per word.`, `Trained on both languages (${int(f.merges.bothMerges)} merges) the Nepali sentence needs ${int(f.tok.neBoth)} tokens.`],
  };
  const pitfalls = { 1: { 0: () => `The Nepali word ${nepal.text} has ${int(nepal.codePoints)} code points, ${int(nepal.clusters)} grapheme clusters and ${int(nepal.bytes)} UTF-8 bytes. Say which one you count.` } };
  const [e1, e2] = subject.exam;
  const exam = (el, c) => {
    examItem(c, el, {
      prompt: e1.prompt,
      parts: [
        {
          ...e1.parts[0],
          answer: `Words ${int(s.words)}. Code points: ${f.words.map((u) => `${u.text} ${int(u.codePoints)}`).join(" + ")} = ${int(f.devCodePoints)}, plus ${int(f.spaces)} spaces = ${int(s.codePoints)}. Clusters: ${f.words.map((u) => int(u.clusters)).join(" + ")} = ${int(f.devClusters)}, plus ${int(f.spaces)} spaces = ${int(s.clusters)}. Bytes: ${int(f.devCodePoints)} × ${int(f.bytesPer)} + ${int(f.spaces)} = ${int(s.bytes)}.`,
          check: { label: "Words, code points, clusters, UTF-8 bytes (4 numbers)", expected: [s.words, s.codePoints, s.clusters, s.bytes], steps: [`Split on spaces: ${int(s.words)} words.`, `Count the code points of each word, then add the ${int(f.spaces)} spaces. Clusters the same way.`, `Each Devanagari code point is ${int(f.bytesPer)} bytes, each space 1.`] },
        },
        { ...e1.parts[1], answer: `Each Devanagari code point is ${int(f.bytesPer)} bytes, and the merges learned from English never combine those bytes, so the sentence stays at ${int(f.devCodePoints * f.bytesPer)} bytes, about ${fmt(f.fert.neEn, 0)} tokens per word, while an English word is often ${fmt(f.fert.enEn, 0)} token. The vocabulary was trained on a different script.` },
        { ...e1.parts[2], answer: `Train the tokenizer on Nepali as well (in the toy, ${int(f.merges.bothMerges)} merges on English and Nepali give ${int(f.tok.neBoth)} tokens for the sentence), use a script-aware vocabulary, normalise to NFC, and split on grapheme clusters or subwords, not bytes.` },
      ],
    });
    examItem(c, el, {
      prompt: e2.prompt,
      parts: [
        {
          ...e2.parts[0],
          answer: `${sundar.text}: ${int(sundar.codePoints)} code points (${chars(sundar.text)}), ${int(sundar.clusters)} clusters (${letters(sundar.text)}), ${int(sundar.bytes)} bytes. ${nepalko.text}: ${int(nepalko.codePoints)} code points, ${int(nepalko.clusters)} clusters (${letters(nepalko.text)}), ${int(nepalko.bytes)} bytes.`,
          check: { label: `${sundar.text}: code points, clusters, bytes; then ${nepalko.text}: code points, clusters, bytes (6 numbers)`, expected: [sundar.codePoints, sundar.clusters, sundar.bytes, nepalko.codePoints, nepalko.clusters, nepalko.bytes], steps: ["Count the code points, then group them into clusters, then multiply by the bytes per code point."] },
        },
        e2.parts[1],
      ],
    });
  };
  mountSubject(root, ctx, subject, "A Nepali word is several code points but one letter to a reader, and three bytes per code point to a computer. A tokenizer that never saw Devanagari falls back to bytes and pays for it in tokens.", [
    legacyTheory(oldTheory(subject), devaFigure, { points, pitfalls }),
    stepPart("step", devaStepFigure, devaSteps()),
    examPart(exam),
  ]);
}
