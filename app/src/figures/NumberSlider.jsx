import { useId, useState } from "react";
import "./NumberSlider.css";

// DESIGN 6.11 control: range + number box + typed-text draft + alert. One implementation for every figure.
// Pointer hold stays in the caller: its onChange calls pa.hold() (usePointerAnnounce) before it speaks.

const PLAIN = /^-?(\d+\.?\d*|\.\d+)$/; // no "1e1", no "0x1"
const ARROWS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };

/** Shift + arrow moves by big. Default key map for slider and box. */
export const shiftStep = (big, snap) => (e, value) => {
  const dir = ARROWS[e.key];
  return e.shiftKey && dir !== undefined && big ? snap(value + dir * big) : undefined;
};

/**
 * @param label        visible label (node)
 * @param name         plain name; number box is "{name} as a number"
 * @param rangeName    aria-label for the slider only (label is maths)
 * @param value,onChange   onChange(v) on slider, valid typed text, Shift + arrow
 * @param min,max,step slider domain; box takes the same unless boxMin/boxMax/boxStep
 * @param snap         number -> allowed value, for slider and keys (default: clamp)
 * @param keepTyped    typed value is used as typed, not snapped
 * @param whole,onStep typed text must be a whole number / a multiple of step
 * @param parse        text -> value | null; replaces the default checks
 * @param partial      text -> true when it is a legal start of a value (not flagged)
 * @param format       value -> box text (default String)
 * @param rule         noun phrase after "Use": default built from min, max, whole, onStep
 * @param named        alert starts with "{name}: use ..."
 * @param big          Shift + arrow step; rangeKey/boxKey(e, value) -> new value | undefined replace the key map
 * @param slider       { min, max, step, value, from(raw)->value }: slider on another scale
 * @param valueText    aria-valuetext of the slider
 * @param hint         optional line under the control
 */
export default function NumberSlider({
  label,
  name,
  rangeName,
  value,
  onChange,
  min,
  max,
  step = 1,
  boxMin = min,
  boxMax = max,
  boxStep = step,
  snap,
  keepTyped = false,
  whole = false,
  onStep = false,
  parse,
  partial,
  format = String,
  rule,
  named = false,
  big,
  rangeKey,
  boxKey,
  slider,
  hint,
  valueText,
  className = "",
  labelClassName = "",
}) {
  const uid = useId();
  const [typed, setDraft] = useState(null); // { text, at } while typing: at = the value the figure holds for that text
  const draft = typed && Object.is(typed.at, value) ? typed.text : null; // value moved elsewhere (Reset): mirror it again
  const clamp = snap ?? ((n) => Math.min(max, Math.max(min, n)) + 0);
  const fromBox =
    parse ??
    ((text) => {
      const t = text.trim();
      if (!PLAIN.test(t)) return null;
      const n = Number(t);
      if (n < boxMin || n > boxMax || (whole && !Number.isInteger(n))) return null;
      if (onStep && Math.abs(n / step - Math.round(n / step)) > 1e-9) return null;
      return keepTyped ? n + 0 : clamp(n);
    });
  const bad = draft !== null && draft.trim() !== "" && fromBox(draft) === null && !(partial?.(draft) ?? false); // empty = mid-edit, never an alert

  const text = rule ?? `${whole ? "a whole number" : "a number"} from ${boxMin} to ${boxMax}${onStep ? ` in steps of ${step}` : ""}`;
  const alert = named ? `${name}: use ${text}.` : `Use ${text}.`;

  const keyWith = (custom) => (e) => {
    const next = (custom ?? shiftStep(big, clamp))(e, value);
    if (next === undefined) return;
    e.preventDefault();
    setDraft(null);
    onChange(next);
  };
  const sl = slider ?? { min, max, step, value, from: (raw) => clamp(raw) };

  return (
    <div className={`nslider ${className}`.trim()}>
      <label htmlFor={`${uid}-range`} className={`nslider-label ${labelClassName}`.trim()}>
        {label}
      </label>
      <input
        id={`${uid}-range`}
        type="range"
        className="nslider-range"
        aria-label={rangeName}
        min={sl.min}
        max={sl.max}
        step={sl.step}
        value={sl.value}
        aria-valuetext={valueText}
        onChange={(e) => {
          setDraft(null);
          onChange(sl.from(Number(e.target.value)));
        }}
        onKeyDown={keyWith(rangeKey)}
      />
      <input
        type="number"
        className="nslider-num"
        aria-label={`${name} as a number`}
        min={boxMin}
        max={boxMax}
        step={boxStep}
        value={draft ?? format(value)}
        aria-invalid={bad || undefined}
        aria-describedby={bad ? `${uid}-err` : undefined}
        onChange={(e) => {
          const t = e.target.value;
          const v = fromBox(t);
          setDraft({ text: t, at: v ?? value });
          if (v !== null) onChange(v);
        }}
        onKeyDown={keyWith(boxKey)}
        onBlur={() => setDraft(null)}
      />
      {bad ? (
        <p id={`${uid}-err`} role="alert" className="nslider-error">
          {alert} The figure keeps the last good value.
        </p>
      ) : null}
      {hint ? <p className="nslider-hint">{hint}</p> : null}
    </div>
  );
}
