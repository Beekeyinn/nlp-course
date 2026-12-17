import { fmtAny } from "../../../js/ui/format.js";

const text = (v, digits) => (typeof v === "string" ? v : fmtAny(v, digits));

function Side({ title, items, digits }) {
  if (!items?.length) return null;
  return (
    <dl className="stepdata-side">
      <dt>{title}</dt>
      {items.map((it, i) => (
        <dd key={i}>
          {it.name ? <span className="stepdata-name">{it.name} = </span> : null}
          <span className="stepdata-val">{text(it.value, digits)}</span>
        </dd>
      ))}
    </dl>
  );
}

// In -> Out strip under a Flow. input/output: [{name?, value}], value = number|vector|matrix|string. Arrow is decoration.
export function StepData({ label = "Data at this step", input, output, inLabel = "In", outLabel = "Out", digits = 4 }) {
  if (!input?.length && !output?.length) return null;
  return (
    <div className="stepdata" role="group" aria-label={label}>
      <Side title={inLabel} items={input} digits={digits} />
      {/* Arrow rides with the Out side: a wrap moves both to the next line, so the arrow never ends one. */}
      <div className="stepdata-to">
        {input?.length && output?.length ? (
          <span className="stepdata-arrow" aria-hidden="true">
            →
          </span>
        ) : null}
        <Side title={outLabel} items={output} digits={digits} />
      </div>
    </div>
  );
}
