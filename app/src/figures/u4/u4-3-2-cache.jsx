import "./u4-3-2-cache.css";

const pct = (x, top) => Math.min(100, Math.max(0, (x / top) * 100));

/** Extra panel: dot products per step with and without a KV cache, and the numbers the cache holds. Values from js/core kvCache. */
export default function Cache432({ values }) {
  const steps = values?.kv?.perStep;
  const dk = values?.kv?.dk;
  if (!Array.isArray(steps) || steps.length === 0 || !Number.isFinite(dk)) return null;
  const top = Math.max(...steps.map((s) => s.withoutCache));
  return (
    <section className="u432c" role="group" tabIndex={0} aria-label="KV cache work step by step">
      <table className="u432c-table">
        <caption>Dot products per step, with and without the cache (d_k = {dk})</caption>
        <thead>
          <tr>
            <th scope="col">Step</th>
            <th scope="col">With cache</th>
            <th scope="col">Recomputed</th>
            <th scope="col">Cached numbers</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((s, i) => (
            <tr key={i}>
              <th scope="row">{i + 1}</th>
              <td>
                <span className="u432c-pair">
                  <svg className="u432c-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                    <rect className="u432c-track" x="0" y="0" width="100" height="8" />
                    <rect className="u432c-with" x="0" y="0" width={pct(s.withCache, top)} height="8" />
                  </svg>
                  <span className="u432c-num">{s.withCache}</span>
                </span>
              </td>
              <td>
                <span className="u432c-pair">
                  <svg className="u432c-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                    <rect className="u432c-track" x="0" y="0" width="100" height="8" />
                    <rect className="u432c-without" x="0" y="0" width={pct(s.withoutCache, top)} height="8" />
                  </svg>
                  <span className="u432c-num">{s.withoutCache}</span>
                </span>
              </td>
              <td className="u432c-num">{s.cachedFloats}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="u432c-total">
        Over all {steps.length} steps: <span className="u432c-num">{values.kv.totalWith}</span> dot products with the cache, <span className="u432c-num">{values.kv.totalWithout}</span> without it.
      </p>
    </section>
  );
}
