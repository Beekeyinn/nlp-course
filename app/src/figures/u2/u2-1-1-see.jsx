import { fmt } from "../../../../js/ui/format.js";
import { FIRST, SECOND, displayMap, followers, shownWords } from "../../subjects/u2-1-1.js";
import { StageFlow } from "../StageFlow.jsx";
import "./u2-1-1-intuition.css";
import { bar } from "../figureHelpers.js";

// Word the step conditions on: step 0 marks I, step 1 marks love, steps 2 and 3 count and divide.
const MARKED = [FIRST, SECOND, null, null];
const TAG = { first: "first word", next: "next word" };

const corpusOf = (v) => (Array.isArray(v?.s?.corpus) ? v.s.corpus : []);
const nameIn = (v) => {
  const names = displayMap(corpusOf(v));
  return (t) => names.get(t) ?? t;
};
// Per sentence: the pair that starts with the word, or "none".
const pairLines = (v, word) => {
  const name = nameIn(v);
  return corpusOf(v).map((sent, i) => {
    const low = shownWords(sent).map((w) => w.toLowerCase());
    const at = low.indexOf(word);
    return at >= 0 && at < low.length - 1 ? `${i + 1}: ${shownWords(sent)[at]} ${shownWords(sent)[at + 1]}` : `${i + 1}: ${name(word)} none`;
  });
};
// Pairs of both words with their counts or shares: [label, value] rows for a two-column grid.
const pairRows = (v, pick) => {
  const name = nameIn(v);
  return [FIRST, SECOND].flatMap((h) => {
    const f = followers(corpusOf(v), h);
    return f.rows.map((r) => [`${name(h)} ${name(r.word)}`, ...pick(f, r)]);
  });
};

// op = what the box does (shown until its step); out = its live result; body = the data inside the box once reached.
const STAGES = [
  {
    id: "markI",
    label: "Mark I",
    op: "mark I and the next word",
    out: "{{iPairs}} pairs",
    title: "Mark I",
    body: (v) => ({ lines: pairLines(v, FIRST) }),
    lines: ["Every I and the word right after it is marked.", "{{iPairs}} pairs start with I, and all {{countILove}} are I love."],
  },
  {
    id: "markLove",
    label: "Mark love",
    op: "mark love and the next word",
    out: "{{lovePairs}} pairs",
    title: "Mark love",
    body: (v) => ({ lines: pairLines(v, SECOND) }),
    lines: ["Every love and the word right after it is marked.", "{{lovePairs}} pairs start with love."],
  },
  {
    id: "count",
    label: "Count",
    op: "tally each pair",
    out: "{{iPairs}} and {{lovePairs}} pairs",
    title: "Count",
    body: (v) => ({
      grid: pairRows(v, (f, r) => [String(r.count), `of ${f.total}`]),
      gridLabel: "Count of each pair out of its first word's pairs",
    }),
    lines: ["Each kind of pair is counted, and so is every pair that starts with the same word.", "I love: {{countILove}} of {{iPairs}}."],
  },
  {
    id: "divide",
    label: "Divide",
    op: "pair count / first-word count",
    out: "love after I: {{pLoveGivenI}}",
    title: "Divide",
    body: (v) => ({
      grid: pairRows(v, (_f, r) => [r.p]),
      gridLabel: "Probability of each pair",
    }),
    lines: ["Each pair count is divided by the count of its first word.", "P(love | I) = {{countILove}} / {{iPairs}} = {{pLoveGivenI}}."],
  },
];

// Packet on each arrow = what travels along it, with live sizes.
const PACKETS = ["{{iPairs}} pairs", "{{lovePairs}} pairs", "counts"];

/** See-it figure for 2.1.1: mark the pairs, count, then divide. The boxes show the marked pairs, counts and shares; the sentences below are the data strip. */
export default function See211({ step = 0, values, animate = true }) {
  const corpus = Array.isArray(values?.s?.corpus) ? values.s.corpus : [];
  const mark = MARKED[step] ?? null;
  const names = displayMap(corpus);
  const nameOf = (t) => names.get(t) ?? t;

  const lines = corpus.map((s) => {
    const shown = shownWords(s);
    const low = shown.map((w) => w.toLowerCase());
    return shown.map((w, i) => ({
      w,
      role: mark && low[i] === mark ? "first" : mark && i > 0 && low[i - 1] === mark ? "next" : null,
    }));
  });

  const pairs = mark ? followers(corpus, mark) : null;
  const shares = step >= 3 ? [FIRST, SECOND].map((h) => ({ h, ...followers(corpus, h) })) : [];

  return (
    <>
      <StageFlow stages={STAGES} packets={PACKETS} step={step} values={values} animate={animate} label="Counting word pairs, four stages" />
      <div className="u211s" role="group" aria-label="Counting the word after I and after love in three sentences">
        <ul className="u211s-sentences" role="list" aria-label="Sentences">
          {lines.map((ws, i) => (
            <li key={i} className="u211s-sentence">
              <span className="u211s-no">Sentence {i + 1}</span>
              <ul className="u211s-words" role="list" aria-label={`Words of sentence ${i + 1}`}>
                {ws.map((c, j) => (
                  <li key={j} className="u211s-chip" data-role={c.role ?? undefined}>
                    {c.w}
                    {c.role ? <small>{TAG[c.role]}</small> : null}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>

        {pairs ? (
          <p className="u211s-count">
            Pairs that start with {nameOf(mark)}: {pairs.total}. {pairs.rows.map((r) => `${nameOf(mark)} ${nameOf(r.word)}: ${r.count}`).join(", ")}.
          </p>
        ) : null}

        {shares.length ? (
          <ul className="u211-bars" role="list" aria-label="Probability of each next word">
            {shares.flatMap(({ h, rows, total }) =>
              rows.map((r) => (
                <li key={`${h}-${r.word}`} className="u211-bar">
                  <span className="u211-word">
                    P({nameOf(r.word)} | {nameOf(h)})
                    <span className="u211-count">
                      {r.count} of {total}
                    </span>
                  </span>
                  <svg className="u211-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                    <rect className="u211-track" x="0" y="0" width="100" height="8" />
                    <rect className="u211-fill" x="0" y="0" width={bar(r.p)} height="8" />
                  </svg>
                  <span className="u211-val">{fmt(r.p)}</span>
                </li>
              )),
            )}
          </ul>
        ) : null}
      </div>
    </>
  );
}
