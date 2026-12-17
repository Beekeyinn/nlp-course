// 1.4.2 bind(subject): values + compute. From subject.data via core; no text import.
// All numbers are integer counts: no values.f. String leaves (tokens, tags, glosses, roles, values.s.*) are display text; lists pre-joined in values.s.
import { porterStem } from "../../../js/core/preprocessing.js";
import { words } from "../../../js/core/text.js";
import { bioEntities, contextWords, lesk } from "../../../js/core/wsd.js";

const stem = (w) => porterStem(w).stem;
const join = (a) => a.join(", ");
// "a", "a and b", "a, b and c"; empty reads "nothing".
const some = (a) => (a.length ? (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a.at(-1)}` : a[0]) : "nothing");

// Compute-question input: not the worked or exam sentences, so the answer cannot be recalled.
const ALT = { sentence: "She sat on the bank of the river and watched the water.", target: "bank" };

// Intuition toy: two adjacent names. Same words the exam answer uses to explain why B exists.
const RAM = { tokens: ["Ram", "Sita", "arrived"], start: ["B-PER", "B-PER", "O"], joined: ["B-PER", "I-PER", "O"] };

export function bind(subject) {
  const { bio, lesk: L } = subject.data;
  const [apple, sundar] = bio.examples;
  const [dep, river] = L.examples;
  const senses = L.senses;
  const [id1, id2] = senses.map((s) => s.id);
  const stops = L.stopWords;

  const ap = bioEntities(apple.tokens, apple.tags);
  const su = bioEntities(sundar.tokens, sundar.tags);

  const ctxOf = (ex) => contextWords(ex.sentence, ex.target, stops);
  const dc = ctxOf(dep);
  const dPlain = lesk(dc, senses);
  const dStem = lesk(dc, senses, { stem });
  const rc = ctxOf(river);
  const rPlain = lesk(rc, senses);

  // Same rule as lesk(): a gloss word matches when it equals a context word, or shares its stem in word-form mode.
  const ctxStems = new Set(dc.map(stem));
  const rows = senses.map((s, k) => ({
    no: k + 1,
    gloss: s.gloss,
    score: dPlain.scores[s.id],
    scoreStem: dStem.scores[s.id],
    shared: some(dPlain.overlap[s.id]),
    words: s.content.map((w) => ({ w, stem: stem(w), shared: dc.includes(w), sharedStem: ctxStems.has(stem(w)) })),
  }));
  const ctx = dc.map((w) => ({
    w,
    stem: stem(w),
    shared: senses.some((s) => s.content.includes(w)),
    sharedStem: senses.some((s) => s.content.some((g) => stem(g) === stem(w))),
  }));
  const sentenceWords = words(dep.sentence).map((w) => ({
    w,
    role: w === dep.target ? "target" : stops.includes(w) ? "stop word" : "context",
  }));
  const stemmed = ctx.find((c) => c.sharedStem && !c.shared); // deposited: matches only through its stem
  const stemGloss = rows[0].words.find((g) => g.sharedStem && !g.shared);

  const ac = contextWords(ALT.sentence, ALT.target, stops);
  const aPlain = lesk(ac, senses);
  // Mistake: stop words left in. The glosses then keep their own stop words too, so "of" matches.
  const aKept = lesk(
    contextWords(ALT.sentence, ALT.target, []),
    senses.map((s) => ({ id: s.id, content: words(s.gloss) })),
  );

  const raw = {
    apple: {
      sentence: apple.sentence,
      tokens: apple.tokens,
      tags: apple.tags,
      spans: ap.entities,
      n: apple.tokens.length,
      counts: ap.counts,
      entities: ap.entities.length,
      nonO: apple.tokens.length - ap.counts.O,
    },
    sundar: { counts: su.counts, entities: su.entities.length },
    dep: {
      target: dep.target,
      words: sentenceWords,
      ctx,
      rows,
      score1: dPlain.scores[id1],
      score2: dPlain.scores[id2],
      stem1: dStem.scores[id1],
      stem2: dStem.scores[id2],
      chosenNo: senses.findIndex((s) => s.id === dPlain.chosen) + 1,
      stemWord: stemmed.stem,
      stemmed: stemmed.w,
      stemGloss: stemGloss.w,
      gain: dStem.scores[id1] - dPlain.scores[id1], // sense-1 matches that only the stemmer finds
    },
    river: { score1: rPlain.scores[id1], score2: rPlain.scores[id2], contextSize: rc.length },
    alt: {
      score1: aPlain.scores[id1],
      score2: aPlain.scores[id2],
      keepStops2: aKept.scores[id2],
      contextSize: ac.length,
    },
    ram: {
      tokens: RAM.tokens,
      start: RAM.start,
      twoCount: bioEntities(RAM.tokens, RAM.start).entities.length,
      oneCount: bioEntities(RAM.tokens, RAM.joined).entities.length,
    },
    senses: senses.map((s) => ({ gloss: s.gloss })),
    // Exam checker keys: one flat answer per part, in the order the part asks.
    sundarCounts: [su.entities.length, su.counts.O],
    riverOverlap: [rPlain.scores[id1], rPlain.scores[id2]],
    s: {
      appleSentence: apple.sentence.replace(/ \.$/, "."),
      tags: join(apple.tags),
      tagged: join(apple.tokens.map((w, i) => `${w} ${apple.tags[i]}`)), // token and tag side by side
      tagTypes: join(bio.tagTypes),
      entities: join(ap.entities.map((e) => `${e.text} (${e.type})`)),
      depSentence: dep.sentence,
      depContext: join(dc),
      depShared1: some(dPlain.overlap[id1]),
      depShared2: some(dPlain.overlap[id2]),
      depStemPair: `${stemmed.w} and ${stemGloss.w}`,
      depStemWord: stemmed.stem,
      riverContext: join(rc),
      riverShared1: some(rPlain.overlap[id1]),
      riverShared2: some(rPlain.overlap[id2]),
      content1: join(senses[0].content),
      content2: join(senses[1].content),
      stopWords: join(stops),
      altContext: join(ac),
      altShared2: some(aPlain.overlap[id2]),
      altKeepShared: some(aKept.overlap[id2]),
    },
  };

  // Right value plus three common mistakes, ascending so the position gives nothing away.
  const options = [raw.alt.score1, raw.alt.score2, raw.alt.keepStops2, raw.alt.contextSize].sort((a, b) => a - b);

  return { values: raw, compute: { input: { ...ALT }, options, labels: { sentence: "sentence", target: "target word" } } };
}
