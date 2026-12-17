import "./tally-list.css";

// TallyList: items with a printed verdict word and a border style. Static; no Play.
// verdicts = { key: { word, style: "solid" | "dashed" } }. Solid = hit, dashed = miss.
// counts = { hit, total }; total may exceed items (a sample). Bad props throw: FigureBoundary shows it.
const isText = (s) => typeof s === "string" && s.trim() !== "";
const isCount = (n) => Number.isInteger(n) && n >= 0;

function check({ items, verdicts, counts, ratio, label, hitLabel }) {
  const at = "TallyList";
  if (!isText(label)) throw new Error(`${at}: label is required (names the figure for assistive tech)`);
  if (!isText(hitLabel)) throw new Error(`${at}: hitLabel must be a non-empty string`);
  if (!Array.isArray(items) || items.length < 1) throw new Error(`${at}: items must be a non-empty array`);
  if (verdicts === null || typeof verdicts !== "object" || Array.isArray(verdicts)) throw new Error(`${at}: verdicts must be an object`);
  for (const [k, v] of Object.entries(verdicts)) {
    if (v === null || typeof v !== "object" || !isText(v.word)) throw new Error(`${at}: verdicts.${k}.word must be a non-empty string`);
    if (v.style !== "solid" && v.style !== "dashed") throw new Error(`${at}: verdicts.${k}.style must be "solid" or "dashed", got ${String(v.style)}`);
  }
  let solid = 0;
  items.forEach((it, i) => {
    const p = `${at}: items[${i}]`;
    if (it === null || typeof it !== "object") throw new Error(`${p} must be an object`);
    if (!isText(it.text)) throw new Error(`${p}.text must be a non-empty string`);
    if (!Object.hasOwn(verdicts, it.verdict)) throw new Error(`${p}.verdict ${String(it.verdict)} is not in verdicts`);
    if (it.note !== undefined && !isText(it.note)) throw new Error(`${p}.note must be a non-empty string`);
    if (verdicts[it.verdict].style === "solid") solid += 1;
  });
  if (counts === null || typeof counts !== "object" || !isCount(counts.hit) || !isCount(counts.total)) throw new Error(`${at}: counts must be { hit, total }, whole numbers from 0 up`);
  const { hit, total } = counts;
  if (hit > total) throw new Error(`${at}: counts.hit ${hit} is above counts.total ${total}`);
  if (total < items.length) throw new Error(`${at}: counts.total ${total} is below the ${items.length} items shown`);
  // Whole set shown: hit must equal the solid items. A sample: the rest of the hits lie outside it.
  if (total === items.length && hit !== solid) throw new Error(`${at}: counts.hit ${hit} but ${solid} items have a solid verdict`);
  if (hit < solid || hit - solid > total - items.length) throw new Error(`${at}: counts.hit ${hit} cannot fit ${solid} solid items out of ${items.length} shown of ${total}`);
  if (ratio !== undefined && ratio !== null && (typeof ratio !== "object" || !isText(ratio.label) || !isText(ratio.text))) throw new Error(`${at}: ratio must be { label, text }, both non-empty strings`);
}

export default function TallyList({ items, verdicts, counts, ratio, label, hitLabel = "Hits" }) {
  check({ items, verdicts, counts, ratio, label, hitLabel });
  const sampled = counts.total > items.length;
  const spoken = `${counts.hit} of ${counts.total}${sampled ? `, ${items.length} shown` : ""}${ratio ? `, ${ratio.label} ${ratio.text}` : ""}`;

  return (
    <div className="tally" role="group" aria-label={label}>
      <ul className="tally-list" role="list">
        {items.map((it, i) => {
          const v = verdicts[it.verdict];
          return (
            <li className="tally-item" key={i} data-style={v.style}>
              <span className="tally-text">{it.text}</span>
              <span className="tally-word">{v.word}</span>
              {it.note ? <span className="tally-note">{it.note}</span> : null}
            </li>
          );
        })}
      </ul>
      <dl className="tally-counts" aria-hidden="true">
        <div>
          <dt>{hitLabel}</dt>
          <dd className="tally-hit">{counts.hit}</dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd className="tally-total">{counts.total}</dd>
        </div>
        {sampled ? (
          <div>
            <dt>Shown</dt>
            <dd className="tally-shown">{items.length}</dd>
          </div>
        ) : null}
        {ratio ? (
          <div>
            <dt>{ratio.label}</dt>
            <dd className="tally-ratio">{ratio.text}</dd>
          </div>
        ) : null}
      </dl>
      <p className="sr-only">{`${hitLabel}: ${spoken}`}</p>
    </div>
  );
}
