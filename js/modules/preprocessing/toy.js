// Toy byte-level tokenizer shared by the Nepali lab and the model answers. Pure (no DOM): safe to import in Node.
import { bpeTrain, initWords, parseCorpus, tokenCount, whitespaceTokenize } from "../../core/preprocessing.js";
import { TRAIN_TEXT } from "./data.js";

export const BYTE = { unit: "byte", endMarker: false };
const trained = {};

/** Merges learned by byte-level BPE on TRAIN_TEXT[key] ("en" or "both"), cached; at most 200. */
export const mergesFor = (key) => (trained[key] ??= bpeTrain(initWords(parseCorpus(TRAIN_TEXT[key]), BYTE), 200).merges);

/** Tokens the toy tokenizer spends on a sentence after its first k merges. */
export const toyTokens = (text, key, k) => tokenCount(whitespaceTokenize(text), mergesFor(key).slice(0, k), BYTE);
