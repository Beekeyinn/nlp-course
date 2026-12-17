// Shared bind helpers for Unit 7 subjects. Pure; imports only js/core and the allowed toy corpus data.
import { bpeTrain, initWords, parseCorpus, textUnits, tokenCount, whitespaceTokenize } from "../../../js/core/preprocessing.js";
import { TRAIN_TEXT } from "../../../js/modules/preprocessing/data.js";

const BYTE = { unit: "byte", endMarker: false }; // bytes as base symbols, no end marker
const MAX_MERGES = 200; // same ceiling as the old toy tokenizer
const learned = new Map(); // corpus text -> merges; training is deterministic, so cache is safe

// Merges learned on a TRAIN_TEXT corpus, key "en" or "both". Throws on any other key.
const mergesOf = (corpus) => {
  if (!Object.hasOwn(TRAIN_TEXT, corpus)) throw new Error(`toyBpe: corpus must be 'en' or 'both', got ${JSON.stringify(corpus)}`);
  const raw = TRAIN_TEXT[corpus];
  if (!learned.has(raw)) learned.set(raw, bpeTrain(initWords(parseCorpus(raw), BYTE), MAX_MERGES).merges);
  return learned.get(raw);
};

// Tokens the byte-level toy tokenizer spends on `text` after the first `merges` merges learned on `corpus`.
// Throws on non-text input or merges not a whole number from 0 to 200.
export function toyBpe({ text, corpus, merges }) {
  if (typeof text !== "string") throw new Error("toyBpe: text must be a string");
  if (!Number.isInteger(merges) || merges < 0 || merges > MAX_MERGES) throw new Error(`toyBpe: merges must be a whole number from 0 to ${MAX_MERGES}, got ${String(merges)}`);
  return tokenCount(whitespaceTokenize(text), mergesOf(corpus).slice(0, merges), BYTE);
}

// Unit counts of `text`: code points, grapheme clusters (rule fallback, same in every browser) and UTF-8 bytes.
export function units(text) {
  const u = textUnits(String(text));
  return { text: String(text), codePoints: u.codePoints, clusters: u.graphemesRules, bytes: u.bytes };
}
