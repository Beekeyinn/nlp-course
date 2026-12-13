// Prompting and decoding arithmetic for the 6.1 pages (Unit 6). Pure, no DOM. Named genai.js: prompting.js belongs to another unit.
// Exports below: signature -> meaning.

// tempSoftmax(logits, T = 1) -> number[]. softmax(z / T). T must be finite and > 0; otherwise every entry is NaN (never a silent T = 1).

// topK(probs, k) -> { keep, mass, probs }. Keep the k most probable tokens (ties: lower index first), renormalise.
// keep = indices best first; mass = probability kept before renormalising; probs = renormalised, 0 for dropped tokens. k < 1 keeps nothing (NaN probs).

// topP(probs, p) -> { keep, mass, probs }. Smallest best-first set whose probability reaches p (always at least one token), renormalised.
// p <= 0 keeps the single best token; p >= 1 keeps all.

// promptTokens({ instructions, example, query }, k) -> instructions + k * example + query.
// maxExamples({ window, instructions, example, query, reserve }) -> largest k with promptTokens(k) + reserve <= window; 0 when nothing fits.

// majorityVote(answers) -> { tally, winner, votes, share }. Self-consistency: tally = [{ answer, votes }] most votes first (ties: first seen).
// winner/votes/share describe tally[0]; an empty list gives winner = null, votes = 0, share = NaN.

// labUsable({ perBatch, batches, failed }) -> { total, usable }. The slide's chain-of-thought example: total = perBatch * batches, usable = total - failed.
// tutorPrice({ rate, hoursPerWeek, weeks, discount }) -> { hours, gross, saving, pay }. discount is a fraction (0.2 = 20%).

import { softmax } from "./attention.js";

export const tempSoftmax = (logits, T = 1) => (Number.isFinite(T) && T > 0 ? softmax(logits.map((z) => z / T)) : logits.map(() => NaN));

const bestFirst = (p) => p.map((_, i) => i).sort((a, b) => p[b] - p[a] || a - b);

function truncate(probs, keep) {
  const mass = keep.reduce((t, i) => t + probs[i], 0);
  return { keep, mass, probs: probs.map((x, i) => (keep.includes(i) ? x / mass : 0)) };
}

export const topK = (probs, k) => truncate(probs, bestFirst(probs).slice(0, Math.max(0, Math.floor(k))));

export function topP(probs, p) {
  const keep = [];
  let cum = 0;
  for (const i of bestFirst(probs)) {
    keep.push(i);
    cum += probs[i];
    if (cum >= p - 1e-12) break;
  }
  return truncate(probs, keep);
}

export const promptTokens = ({ instructions, example, query }, k) => instructions + k * example + query;

export function maxExamples({ window, instructions, example, query, reserve }) {
  if (!(example > 0)) return 0;
  return Math.max(0, Math.floor((window - instructions - query - reserve) / example));
}

export function majorityVote(answers) {
  const count = new Map();
  answers.forEach((a) => count.set(a, (count.get(a) ?? 0) + 1));
  const first = (a) => answers.indexOf(a);
  const tally = [...count].map(([answer, votes]) => ({ answer, votes })).sort((a, b) => b.votes - a.votes || first(a.answer) - first(b.answer));
  const top = tally[0];
  return { tally, winner: top ? top.answer : null, votes: top ? top.votes : 0, share: top ? top.votes / answers.length : NaN };
}

export function labUsable({ perBatch, batches, failed }) {
  const total = perBatch * batches;
  return { total, usable: total - failed };
}

export function tutorPrice({ rate, hoursPerWeek, weeks, discount }) {
  const hours = hoursPerWeek * weeks;
  const gross = rate * hours;
  const saving = discount * gross;
  return { hours, gross, saving, pay: gross - saving };
}
