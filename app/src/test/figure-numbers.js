// Shared figure-test guards: every printed number is a real number string, no placeholder text leaks, every control name is plain.
// Bind tests check values; these catch a figure that reads a wrong key and prints "-", "NaN" or nothing.
import { computeAccessibleName } from "dom-accessibility-api";

// Slots that hold a number: definition data, table cells, outputs, and class names that say count/num/val/score/prob/total.
const SLOT = 'dd, td, output, [class*="count"], [class*="-num"], [class*="-val"], [class*="score"], [class*="prob"], [class*="total"]';
// Leaked placeholder text: a value that did not resolve. Substring match, no word boundary (the stricter of the two old rules).
const BROKEN = String.raw`NaN|undefined|null|-?Infinity|\[object|\{\{|\}\}`;
const BAD_TEXT = new RegExp(BROKEN);
/** BROKEN plus the missing-value marks: "∞", an em dash, a lone dash. For printed text where no dash is meant. */
export const BLANK_TEXT = new RegExp(String.raw`${BROKEN}|∞|—|(?:^|\s)-(?=\s|$)`);
const EMPTY = /^\s*[-–—]?\s*$/;
// Display number in a numeric slot: 1, -2, 0.0294, 1,024, 3.5e-7, 62%. Looser than REAL_NUMBER on purpose: slots print grouped and percent values.
export const NUMBER = /^[-−]?\d[\d,]*(\.\d+)?(e[-+]?\d+)?%?$/i;
/** A real printed number: plain digits, optional minus, optional decimals. Not "-", "—", "NaN", "", "1,024". The strict form. */
export const REAL_NUMBER = /^-?\d+(\.\d+)?$/;

const text = (el) => (el.textContent ?? "").replace(/\s+/g, " ").trim();

// Returns problems, [] when clean. skip = slots allowed empty or dash. numeric = slots that must be a bare number.
export function numberProblems(root, { skip = null, numeric = null } = {}) {
  const found = [];
  const whole = text(root);
  const bad = whole.match(BAD_TEXT);
  if (bad) found.push(`text contains "${bad[0]}": ...${whole.slice(Math.max(0, whole.indexOf(bad[0]) - 30), whole.indexOf(bad[0]) + 30)}...`);
  for (const el of root.querySelectorAll(SLOT)) {
    if (skip && el.matches(skip)) continue;
    if (el.matches("input, select, textarea") || el.querySelector("input, select, textarea")) continue;
    if (EMPTY.test(text(el))) found.push(`empty or dash slot <${el.tagName.toLowerCase()} class="${el.className}">: "${text(el)}"`);
  }
  if (numeric) {
    for (const el of root.querySelectorAll(numeric)) {
      if (!NUMBER.test(text(el).replace(/^Marked /, ""))) found.push(`not a number <${el.tagName.toLowerCase()} class="${el.className}">: "${text(el)}"`);
    }
  }
  // Number inputs and sliders must hold a number.
  for (const el of root.querySelectorAll('input[type="range"], input[type="number"]')) {
    if (el.value !== "" && !NUMBER.test(el.value)) found.push(`input value is not a number: "${el.value}"`);
  }
  return found;
}

/** Texts of the nodes matching sel that are not a real number string. Empty array = all good. */
export const notReal = (root, sel) => [...root.querySelectorAll(sel)].map((n) => n.textContent.trim()).filter((t) => !REAL_NUMBER.test(t));

/** Text of root without rendered maths (KaTeX keeps its TeX source in the DOM, so "1 - z_t" would read as a lone dash). */
export const plainText = (root) => {
  const copy = root.cloneNode(true);
  copy.querySelectorAll('[role="math"], .katex').forEach((n) => n.remove());
  return copy.textContent;
};

// A control name that speaks maths ("x sub t", "math", "annotation") or leaks TeX (\ $ ^ _ { }). Union of the two old rules. sub/sup match lowercase only: that is how MathML is read aloud, and "Sub-layer" is a real name.
const MATH_NAME = /\\|\$|[\^_{}]|\b(?:sub|sup|subscript|superscript)\b|\b(?:[Aa]nnotation|[Mm]ath)\b/;
/** Accessible name with no spoken maths and no raw TeX, and not empty. Use with toHaveAccessibleName. */
export const PLAIN_NAME = new RegExp(`^(?!.*(?:${MATH_NAME.source})).+$`, "s");

/** Controls whose accessible name speaks MathML or leaks TeX ("x sub t", "\\delta", "$T$"). */
export function badNames(root) {
  const bad = [];
  for (const el of root.querySelectorAll("input, select, textarea, button, [role='slider'], [role='radio'], [role='checkbox'], [role='button']")) {
    const name = computeAccessibleName(el);
    if (MATH_NAME.test(name)) bad.push(`${el.tagName.toLowerCase()}: "${name}"`);
  }
  return bad;
}
