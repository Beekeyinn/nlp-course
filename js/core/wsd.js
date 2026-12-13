// BIO counts and simplified Lesk (subject 1.4.2). Pure, DOM-free. Standard forms, not in slides.

// bioEntities(tokens, tags) -> { entities: [{ text, type, start, end }], counts: { B, I, O }, invalid, lengthMismatch }.
// tags "B-X" | "I-X" | "O", case matters; end exclusive; text = tokens joined by one space.

// invalid = indices of a stray I (after O or another type, opens own entity) or a malformed tag (lowercase, no type).
// Malformed tags are not counted and close the open entity.

// lengthMismatch = tokens and tags differ in length.
// Valid tagging: entities.length === counts.B, invalid empty, no mismatch.

// contextWords(sentence, target, stopWords) -> lower-cased words minus stop words and target, order kept.
// lesk(context, senses, { stem }) -> { scores, overlap, chosen, tie }; senses [{ id, content: string[] }].

// overlap[id] = unique context words whose stem equals a gloss word's stem; scores[id] = its length.
// chosen = first top id, null when top is 0; tie = 2+ senses share non-zero top. stem defaults to identity.

import { words } from "./text.js";

export function bioEntities(tokens, tags) {
  const entities = [];
  const counts = { B: 0, I: 0, O: 0 };
  const invalid = [];
  let cur = null;
  tags.forEach((tag, i) => {
    // malformed ("b-per", "o", "B", "X-PER") is reported, never read as O: it would hide a tagging error behind a clean count
    if (!/^(O|[BI]-.+)$/.test(String(tag))) {
      invalid.push(i);
      cur = null;
      return;
    }
    const [p, type = ""] = tag === "O" ? ["O"] : String(tag).split("-");
    if (p === "B" || p === "I") counts[p] += 1;
    else counts.O += 1;
    if (p === "B") {
      cur = { type, start: i, end: i + 1 };
      entities.push(cur);
    } else if (p === "I") {
      if (cur && cur.type === type && cur.end === i) cur.end = i + 1;
      else {
        invalid.push(i);
        cur = { type, start: i, end: i + 1 };
        entities.push(cur);
      }
    } else cur = null;
  });
  return { entities: entities.map((e) => ({ ...e, text: tokens.slice(e.start, e.end).join(" ") })), counts, invalid, lengthMismatch: tokens.length !== tags.length };
}

export function contextWords(sentence, target, stopWords = []) {
  const skip = new Set([...stopWords, target].map((w) => String(w).toLowerCase()));
  return words(sentence).filter((w) => !skip.has(w));
}

export function lesk(context, senses, { stem = (w) => w } = {}) {
  const uniq = [...new Set(context)];
  const scores = {};
  const overlap = {};
  for (const s of senses) {
    const stems = new Set(s.content.map(stem));
    overlap[s.id] = uniq.filter((w) => stems.has(stem(w)));
    scores[s.id] = overlap[s.id].length;
  }
  const top = Math.max(0, ...senses.map((s) => scores[s.id]));
  const best = senses.filter((s) => scores[s.id] === top && top > 0);
  return { scores, overlap, chosen: best[0]?.id ?? null, tie: best.length > 1 };
}
