import "./rows.css";

// items: { id, words, wait }. wait keeps the space but hides the row.
export default function Rows({ items, label }) {
  return (
    <ul className="u9r-rows" role="list" aria-label={label}>
      {items.map((r) => (
        <li key={r.id} className="u9r-row" data-wait={r.wait ? "" : undefined} aria-hidden={r.wait ? "true" : undefined}>
          <span className="u9r-id">{r.id}</span>
          <span className="u9r-words">{r.words}</span>
        </li>
      ))}
    </ul>
  );
}
