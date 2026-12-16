// Cost of attention and its cheaper variants (4.4.3). Pure maths, no DOM.

// Causal sliding window: token i reads itself and the w - 1 tokens before it. Visible cells per row.
export const windowRows = (n, w) => Array.from({ length: n }, (_, i) => Math.min(i + 1, w));
export const windowPairs = (n, w) => windowRows(n, w).reduce((s, v) => s + v, 0);

// Same window as a 0/1 grid (1 = may read), for drawing.
export const windowGrid = (n, w) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j <= i && i - j < w ? 1 : 0)));

// One layer, big-O terms: attention operation n^2 d, projections and feed-forward n d^2. share = attention / total = n / (n + d).
export function fullLayerCost(n, d) {
  const attention = n * n * d;
  const dense = n * d * d;
  return { attention, dense, total: attention + dense, attentionShare: attention / (attention + dense) };
}

// Key-value cache: 2 (K and V) * layers * tokens * (kv heads * head width) * bytes. kvHeads = heads is full multi-head attention.
export const kvCacheBytes = ({ layers, n, kvHeads, headDim, bytes }) => 2 * layers * n * kvHeads * headDim * bytes;
