// Greedy and beam decoding over a table of next-token probabilities (3.4.2). Pure, no imports.
// table[prefix] = { token: p }; prefix = tokens joined by one space, "" = start.
export const EOS = "<EOS>";
const keyOf = (tokens) => tokens.join(" ");

function distOf(table, tokens) {
  const dist = table[keyOf(tokens)];
  if (!dist) throw new Error(`decoding: no row for prefix "${keyOf(tokens)}"`);
  return Object.entries(dist);
}

/** Greedy: highest-probability token each step, stop at EOS or maxLen. First of a tie wins. */
export function greedyDecode(table, maxLen) {
  const tokens = [];
  const steps = [];
  let prob = 1;
  for (let t = 0; t < maxLen; t += 1) {
    const [token, p] = distOf(table, tokens).reduce((best, e) => (e[1] > best[1] ? e : best));
    steps.push({ prefix: [...tokens], token, p });
    tokens.push(token);
    prob *= p;
    if (token === EOS) break;
  }
  return { tokens, prob, logProb: Math.log(prob), steps };
}

const score = (h, norm) => (norm ? h.logProb / h.tokens.length : h.logProb);

/** Beam width k. Done (EOS) hypotheses stay in the beam. norm ranks by log prob per token. */
export function beamSearch(table, k, maxLen, { norm = false } = {}) {
  let beam = [{ tokens: [], prob: 1, logProb: 0, done: false }];
  const steps = [];
  for (let t = 0; t < maxLen && beam.some((h) => !h.done); t += 1) {
    const candidates = beam.flatMap((h) =>
      h.done
        ? [h]
        : distOf(table, h.tokens).map(([token, p]) => ({
            tokens: [...h.tokens, token],
            prob: h.prob * p,
            logProb: h.logProb + Math.log(p),
            done: token === EOS,
          })),
    );
    candidates.sort((a, b) => score(b, norm) - score(a, norm));
    beam = candidates.slice(0, k);
    steps.push({ candidates, kept: beam });
  }
  return { steps, best: beam[0] };
}
