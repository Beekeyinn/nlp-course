import { useId, useState } from "react";
import { bioEntities } from "../../../../js/core/wsd.js";
import "./u1-4-2-intuition.css";

// Pick list: tag value, then what it means in words.
const TAGS = [
  ["O", "O: outside every entity"],
  ["B-PER", "B-PER: starts a person"],
  ["I-PER", "I-PER: continues a person"],
  ["B-ORG", "B-ORG: starts an organization"],
  ["I-ORG", "I-ORG: continues an organization"],
];

/**
 * Tokens grouped into entity boxes. Type = printed word + outline style (CSS), never colour.
 * tags null = bare tokens; numberB adds a running count to every B tag.
 */
export function Strip({ tokens, tags = null, spans = [], numberB = false, label }) {
  const segs = [];
  for (let i = 0; i < tokens.length; ) {
    const sp = spans.find((s) => s.start === i);
    const to = sp ? sp.end : i + 1;
    segs.push({ type: sp?.type ?? null, from: i, to });
    i = to;
  }
  let b = 0;
  const order = (tags ?? []).map((t) => (t.startsWith("B-") ? ++b : 0));

  return (
    <ol className="u142-strip" aria-label={label}>
      {segs.map((seg) => (
        <li key={seg.from} className="u142-seg" data-ent={seg.type ?? undefined}>
          {seg.type ? <span className="u142-etype">{seg.type}</span> : null}
          <ul className="u142-toks" role="list">
            {tokens.slice(seg.from, seg.to).map((t, k) => {
              const at = seg.from + k;
              const tag = tags?.[at];
              return (
                <li key={at} className="u142-tok" data-b={order[at] ? true : undefined}>
                  <span className="u142-word">{t}</span>
                  {tag ? <span className="u142-tag">{tag}</span> : null}
                  {numberB && order[at] ? <span className="u142-count">count {order[at]}</span> : null}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
}

// Article by how the first letter of the tag is spoken: "an I-PER", "an O", "a B-PER".
const article = (tag) => (/^[AEFHILMNORSX]/i.test(tag) ? "an" : "a");

// Strict rule: only a run starting at a B tag is an entity. Core also lists an orphan I as an entity; drop those here (core untouched).
const strictEntities = (bio, tags) => bio.entities.filter((e) => tags[e.start].startsWith("B-"));

const say = (tokens, tags, bio, ents) => {
  const n = ents.length;
  const found = n ? ents.map((e) => `${e.text}, ${e.type}`).join("; ") : "none";
  const stray = bio.invalid.map((i) => `${tokens[i]} has ${article(tags[i])} ${tags[i]} tag with no matching tag before it`).join("; ");
  return `Tags ${tags.join(", ")}. ${n} ${n === 1 ? "entity" : "entities"}: ${found}. ${bio.counts.B} B ${bio.counts.B === 1 ? "tag" : "tags"}.${stray ? ` Problem: ${stray}.` : ""}`;
};

/** Intuition figure: pick a BIO tag per word; entities split, join or break as the tags change. */
export default function Intuition142({ values }) {
  const uid = useId();
  const { tokens, start } = values.ram;
  const [tags, setTags] = useState(start);
  const bio = bioEntities(tokens, tags);
  const ents = strictEntities(bio, tags);
  const n = ents.length;

  return (
    <div className="u142" role="group" aria-label="BIO tags for the words Ram Sita arrived">
      <div className="u142-picks">
        {tokens.map((t, i) => (
          <div key={t} className="u142-pick">
            <label htmlFor={`${uid}-${i}`}>
              {t}
              <span className="sr-only"> tag</span>
            </label>
            <select
              id={`${uid}-${i}`}
              className="u142-select"
              value={tags[i]}
              onChange={(e) => setTags((cur) => cur.map((x, k) => (k === i ? e.target.value : x)))}
            >
              {TAGS.map(([v, text]) => (
                <option key={v} value={v}>
                  {text}
                </option>
              ))}
            </select>
          </div>
        ))}
        <button type="button" className="ctl u142-reset" onClick={() => setTags(start)}>
          Reset to the example
        </button>
      </div>

      <Strip tokens={tokens} tags={tags} spans={ents} label="Words grouped into entities" />

      <p className="u142-count-line">
        B tags {bio.counts.B}, I tags {bio.counts.I}. Entities read: <strong>{n}</strong>.
      </p>
      {n ? (
        <ul className="u142-ents" aria-label="Entities read from the tags">
          {ents.map((e) => (
            <li key={e.start}>
              <span className="u142-etype">{e.type}</span> {e.text}
            </li>
          ))}
        </ul>
      ) : (
        <p className="u142-note">No entities: no word is tagged B.</p>
      )}
      {bio.invalid.length ? (
        <ul className="u142-warn" aria-label="Tag problems">
          {bio.invalid.map((i) => (
            <li key={i}>
              Problem: {tokens[i]} is tagged {tags[i]}, but no {tags[i].replace("I-", "B-")} or {tags[i]} comes right before it, so it is not counted as an entity.
            </li>
          ))}
        </ul>
      ) : null}

      <p className="u142-hint">Choose a tag for each word and watch the entities split, join or break.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {say(tokens, tags, bio, ents)}
      </p>
    </div>
  );
}
