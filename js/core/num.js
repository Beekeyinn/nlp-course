// Array extremes without spread: Math.max(...big) throws RangeError on huge arrays.

/** Max by loop. NaN propagates, empty gives -Infinity (same as Math.max). */
export function maxOf(arr) {
  let m = -Infinity;
  for (const x of arr) m = Math.max(m, x);
  return m;
}

/** Min by loop. NaN propagates, empty gives Infinity (same as Math.min). */
export function minOf(arr) {
  let m = Infinity;
  for (const x of arr) m = Math.min(m, x);
  return m;
}

/** { min, max } over finite entries. None finite: both NaN. */
export function minMax(arr) {
  let min = Infinity;
  let max = -Infinity;
  for (const x of arr) {
    if (!Number.isFinite(x)) continue;
    if (x < min) min = x;
    if (x > max) max = x;
  }
  return min > max ? { min: NaN, max: NaN } : { min, max };
}
