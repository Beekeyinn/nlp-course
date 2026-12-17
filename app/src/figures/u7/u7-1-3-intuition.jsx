import { useId, useState } from "react";
import { bleuOf, clippedPairs } from "../../../../js/core/applications.js";
import { ngrams } from "../../../../js/core/ngram.js";
import { fmt } from "../../../../js/ui/format.js";
import TokenMatch from "./token-match.jsx";
import "./u7-1-3-intuition.css";

const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
const plain = (x) => String(+x.toFixed(4));
const lower = (ws) => ws.map((w) => w.toLowerCase());

// "3/5 = 0.6"; no grams at all gives precision 0 by the core's rule, so say why.
const ratio = (o, none) => (o.total === 0 ? `0 (${none})` : `${o.clipped}/${o.total} = ${plain(o.p)}`);
const NONE = { 1: "no words", 2: "no word pairs" };

/** One order of overlap: kept candidate words against the reference, clipped pairs drawn. */
function Overlap({ n, kept, refWords, order, label }) {
  // Words keep their typed case; matching ignores case, like BLEU.
  const one = (g) => (n === 1 ? g[0] : g);
  const top = ngrams(kept, n).map(one);
  const bottom = ngrams(refWords, n).map(one);
  return (
    <TokenMatch
      rows={[
        { role: "candidate", tokens: top },
        { role: "reference", tokens: bottom },
      ]}
      matches={clippedPairs(lower(kept), lower(refWords), n)}
      counts={{ matched: order.clipped, top: top.length, bottom: bottom.length }}
      n={n}
      matchLabel="Clipped matches"
      ratios={[{ label: `P${n}`, value: ratio(order, NONE[n]) }]}
      label={label}
    />
  );
}

/** Intuition figure for 7.1.3: keep or drop candidate words and watch clipped matches, brevity penalty and BLEU-2 move. */
export default function Intuition713({ values }) {
  const uid = useId();
  const { tokens, m } = values;
  const [on, setOn] = useState(() => tokens.cand.map(() => true));
  const kept = tokens.cand.filter((_, i) => on[i]);
  const s = bleuOf(kept.join(" "), m.reference, { maxN: 2 });
  const [o1, o2] = s.orders;
  const toggle = (i) => setOn((cur) => cur.map((v, k) => (k === i ? !v : v)));
  const said = `Candidate has ${kept.length} of ${tokens.cand.length} words. P1 ${ratio(o1, NONE[1])}. P2 ${ratio(o2, NONE[2])}. Brevity penalty ${show(s.bp)}. BLEU-2 ${show(s.bleu)}.`;

  return (
    <div className="u713" role="group" aria-label="Keep or drop candidate words and score the translation">
      <fieldset className="u713-pick">
        <legend className="u713-legend">Candidate words to keep</legend>
        <div className="u713-opts">
          {tokens.cand.map((w, i) => (
            <label key={i} className="u713-opt">
              <input type="checkbox" name={`${uid}-w${i}`} checked={on[i]} onChange={() => toggle(i)} />
              {w}
            </label>
          ))}
        </div>
      </fieldset>
      <Overlap n={1} kept={kept} refWords={tokens.ref} order={o1} label="Single words, candidate against reference" />
      <Overlap n={2} kept={kept} refWords={tokens.ref} order={o2} label="Word pairs, candidate against reference" />
      <p className="u713-line">
        Candidate length <code>{s.c}</code>, reference length <code>{s.r}</code>, brevity penalty <code>{show(s.bp)}</code>.
      </p>
      <p className="u713-out">BLEU-2 = {show(s.bleu)}</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said}
      </p>
    </div>
  );
}
