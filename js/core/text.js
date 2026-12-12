// Shared word tokenizer. One regex for the whole site.

/** Letters, marks, digits; inner apostrophe (' or ’) kept. Global: use via String.match. */
export const WORD = /[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu;

/** Lower-cased words of text. Empty or null gives []. */
export const words = (text) => String(text ?? "").toLowerCase().match(WORD) ?? [];
