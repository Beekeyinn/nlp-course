import { Fragment } from "react";
import "./value-bars.css";

// ValueBars: labelled horizontal bars. Static; no Play, no timer.
// Bad props throw: FigureBoundary shows it.

const isText = (s) => typeof s === "string" && s.trim() !== "";
const isNum = (n) => typeof n === "number" && Number.isFinite(n);
const EPS = 1e-9; // float noise on value === max

// groups = [{ title?, bars: [{ label, value, text, mark? }] }].
// value >= 0 sets bar length only; text = printed value from bind.
// value null or non-finite (undefined maths, e.g. 0/0) = empty dashed track; text says why.
function check(groups, max, bracket, label) {
  const at = "ValueBars";
  if (!isText(label)) throw new Error(`${at}: label is required (names the figure for assistive tech)`);
  if (!Array.isArray(groups) || groups.length < 1) throw new Error(`${at}: groups must be a non-empty array`);
  if (max !== undefined && max !== null && !(isNum(max) && max > 0)) throw new Error(`${at}: max must be a number above 0, got ${String(max)}`);
  // Own scale per group would make equal values draw unequal bars across groups.
  if (groups.length > 1 && !(max > 0)) throw new Error(`${at}: max is required with ${groups.length} groups`);
  const flat = [];
  groups.forEach((g, gi) => {
    if (g === null || typeof g !== "object") throw new Error(`${at}: groups[${gi}] must be an object`);
    if (!Array.isArray(g.bars) || g.bars.length < 1) throw new Error(`${at}: groups[${gi}].bars must be a non-empty array`);
    if (g.title !== undefined && !isText(g.title)) throw new Error(`${at}: groups[${gi}].title must be a non-empty string`);
    if (groups.length > 1 && !isText(g.title)) throw new Error(`${at}: groups[${gi}].title is missing (needed to tell ${groups.length} groups apart)`);
    g.bars.forEach((b, bi) => {
      const p = `${at}: groups[${gi}].bars[${bi}]`;
      if (b === null || typeof b !== "object") throw new Error(`${p} must be an object`);
      if (!isText(b.label)) throw new Error(`${p}.label must be a non-empty string`);
      if (typeof b.value !== "number" && b.value !== null) throw new Error(`${p}.value must be a number from 0 up, or null for no value, got ${String(b.value)}`);
      if (isNum(b.value) && b.value < 0) throw new Error(`${p}.value must be a number from 0 up, got ${b.value}`);
      if (!isText(b.text)) throw new Error(`${p}.text must be the printed value, a non-empty string`);
      // mark = word ("chosen", "source") or true ("marked"): thick border + word, never hue alone.
      if (b.mark !== undefined && b.mark !== null && b.mark !== true && !isText(b.mark)) throw new Error(`${p}.mark must be a word or true, got ${String(b.mark)}`);
      if (max && isNum(b.value) && b.value > max * (1 + EPS)) throw new Error(`${p}.value ${b.value} is above max ${max}`);
      flat.push({ gi, bi, bar: b });
    });
  });

  // max = full-track value for all groups; omitted: each group scales on its own largest value.
  // bracket = { from, to, text, word = "gap" } joins two bars of ONE group; both need a value.
  // from / to = flat bar index over all groups in order (labels may repeat across groups, so no label lookup).
  let gap = null;
  if (bracket !== undefined && bracket !== null) {
    if (typeof bracket !== "object") throw new Error(`${at}: bracket must be an object`);
    if (!isText(bracket.text)) throw new Error(`${at}: bracket.text must be the printed value, a non-empty string`);
    if (bracket.word !== undefined && !isText(bracket.word)) throw new Error(`${at}: bracket.word must be a non-empty string`);
    const find = (k, name) => {
      if (!Number.isInteger(k) || k < 0 || k >= flat.length) throw new Error(`${at}: bracket.${name} must be a bar index from 0 to ${flat.length - 1}, got ${String(k)}`);
      if (!isNum(flat[k].bar.value)) throw new Error(`${at}: bracket.${name} bar ${k} has no value to measure from`);
      return flat[k];
    };
    const a = find(bracket.from, "from");
    const b = find(bracket.to, "to");
    if (a === b) throw new Error(`${at}: bracket.from and bracket.to are the same bar`);
    if (a.gi !== b.gi) throw new Error(`${at}: bracket must join two bars of one group`);
    gap = { gi: a.gi, a: a.bar, b: b.bar, text: bracket.text, word: bracket.word ?? "gap" };
  }
  return gap;
}

const markWord = (m) => (m === true ? "marked" : m);
const share = (v, scale) => Math.min(1, v / scale); // 0..1 of the track

// animate: bar length eases over --dur-step; tokens collapse it under reduced motion. Never self-starts.
const width = (s) => [...s].length; // characters, for the value column in ch
export default function ValueBars({ groups, max, bracket, label, animate = false }) {
  const gap = check(groups, max, bracket, label);

  return (
    <div className="vbars" role="group" aria-label={label} data-animate={animate ? "" : undefined}>
      <div className="vbars-visual" aria-hidden="true">
        {groups.map((g, gi) => {
          // Group scale: shared max when given, else this group's largest value (none or all zero: 1, so nothing divides by 0).
          const scale = max ?? (Math.max(0, ...g.bars.map((b) => b.value).filter(isNum)) || 1);
          const showGap = gap && gap.gi === gi;
          const lo = showGap ? Math.min(gap.a.value, gap.b.value) : 0;
          const hi = showGap ? Math.max(gap.a.value, gap.b.value) : 0;
          // One value column per group, wide enough for its longest text (gap text too): every track starts and ends at the same x.
          const cols = Math.max(...g.bars.map((b) => width(b.text)), showGap ? width(gap.text) : 0);
          return (
            <div className="vbars-group" key={gi}>
              {g.title ? <p className="vbars-title">{g.title}</p> : null}
              {g.bars.map((b, bi) => {
                const word = b.mark ? markWord(b.mark) : null;
                const empty = !isNum(b.value);
                return (
                  <div className="vbars-row" key={bi} data-mark={word ? "" : undefined}>
                    <span className="vbars-label">
                      {b.label}
                      {word ? <span className="vbars-chip">{word}</span> : null}
                    </span>
                    <span className="vbars-body">
                      <span className="vbars-track" data-empty={empty ? "" : undefined}>
                        <span className="vbars-fill" style={{ transform: `scaleX(${empty ? 0 : share(b.value, scale)})` }} />
                      </span>
                      <span className="vbars-val" style={{ flexBasis: `${cols}ch` }}>
                        {b.text}
                      </span>
                    </span>
                  </div>
                );
              })}
              {showGap ? (
                <div className="vbars-row vbars-gaprow">
                  <span className="vbars-label">
                    <span className="vbars-gapword">{gap.word}</span>
                    {` between ${gap.a.label} and ${gap.b.label}`}
                  </span>
                  <span className="vbars-body">
                    <span className="vbars-gaptrack">
                      <span className="vbars-bracket" style={{ left: `${share(lo, scale) * 100}%`, width: `${(share(hi, scale) - share(lo, scale)) * 100}%` }} />
                    </span>
                    <span className="vbars-val" style={{ flexBasis: `${cols}ch` }}>
                      {gap.text}
                    </span>
                  </span>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      {/* Spoken form: each value once, with its word. */}
      <div className="sr-only">
        {groups.map((g, gi) => (
          <Fragment key={gi}>
            {g.title ? <p>{g.title}</p> : null}
            <dl>
              {g.bars.map((b, bi) => (
                <Fragment key={bi}>
                  <dt>{b.label}</dt>
                  <dd>{b.mark ? `${b.text}, ${markWord(b.mark)}` : b.text}</dd>
                </Fragment>
              ))}
              {gap && gap.gi === gi ? (
                <Fragment>
                  <dt>{`${gap.word} between ${gap.a.label} and ${gap.b.label}`}</dt>
                  <dd>{gap.text}</dd>
                </Fragment>
              ) : null}
            </dl>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
