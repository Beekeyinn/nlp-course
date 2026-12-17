// Helpers shared by the 8.2.3 Intuition and See figures.
import { signed, trim4 } from "../../subjects/u8-shared.js";

// two scores on a 0 to 1 scale: |sum| reaches 2
export const BAR_MAX = 2;

// one sharing method: a bar per word, the sum, the shift. length = size, sign = printed text and word, never hue
export function sharingGroup(title, words, scores, shift) {
  const sum = scores.reduce((a, b) => a + b, 0);
  const bar = (label, v) => ({ label, value: Math.abs(+v.toFixed(4)), text: signed(v), mark: +v.toFixed(4) < 0 ? "negative" : undefined });
  const bars = [...words.map((w, i) => bar(w, scores[i])), bar("Sum of the scores", sum), bar("Shift", shift)];
  // bracket joins sum and shift bars: it spans their lengths
  const gap = trim4(Math.abs(Math.abs(+sum.toFixed(4)) - Math.abs(+shift.toFixed(4))));
  return { group: { title, bars }, bracket: { from: words.length, to: words.length + 1, text: gap, word: "gap" } };
}
