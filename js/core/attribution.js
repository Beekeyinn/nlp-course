// Occlusion attribution. Pure, no DOM; score is any classifier.

/** score(list) -> number. Returns { full, without[], attribution[] }: without[i] = score minus item i, attribution[i] = full - without[i]. */
// Positive attribution: item pushed score up. Items never mutated.
export function occlusionAttribution(items, score) {
  const full = score([...items]);
  const without = items.map((_, i) => score(items.filter((__, j) => j !== i)));
  return { full, without, attribution: without.map((w) => full - w) };
}
