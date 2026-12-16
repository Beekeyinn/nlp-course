// Numbers: years from data.eras, counts, differences; no values.f (whole numbers, fmt adds decimals).
// String leaves, display only: when.<id> (may be "1980s"), s.era, amb, eras.

const PLAIN_YEAR = /^[1-9]\d{3}$/;

// Compute-question pair: not the walk's pair (Turing test, ELIZA), so the answer cannot be recalled.
const ALT_FROM = "eliza";
const ALT_TO = "transformer";

export function bind(subject) {
  const { eras, ambiguity } = subject.data;
  const events = eras.flatMap((e) => e.events);

  const when = Object.fromEntries(events.map((e) => [e.id, e.year]));
  const year = Object.fromEntries(events.filter((e) => PLAIN_YEAR.test(e.year)).map((e) => [e.id, Number(e.year)]));
  // Fails loudly (undefined in a finite check) if the text drops a landmark the prose or checks name.
  const must = (id) => {
    if (!Number.isFinite(year[id])) throw new Error(`u1-1-1: landmark "${id}" needs a plain four-digit year`);
    return year[id];
  };

  const from = must(ALT_FROM);
  const to = must(ALT_TO);
  const alt = {
    right: to - from,
    inclusive: to - from + 1, // both end years counted
    fromTuring: to - must("turing"), // wrong start landmark
    toWord2vec: must("word2vec") - from, // wrong end landmark
  };

  const perEra = eras.map((e) => e.events.length);
  const cum = perEra.map((_, i) => perEra.slice(0, i + 1).reduce((t, n) => t + n, 0));

  const raw = {
    year,
    when,
    gap: { turingEliza: must("eliza") - must("turing") },
    span: must("chatgpt") - must("turing"),
    eraCount: eras.length,
    levels: ambiguity.length,
    perEra,
    cum,
    alt,
    s: { era: eras.map((e) => e.name) },
    amb: ambiguity,
    eras,
  };

  // Right value plus three real mistakes (inclusive count, wrong start, wrong end), ascending so the position gives nothing away.
  const options = [alt.right, alt.inclusive, alt.fromTuring, alt.toWord2vec].sort((a, b) => a - b);

  return { values: raw, compute: { input: { from, to }, options, labels: { from: "ELIZA year", to: "Transformer year" } } };
}
