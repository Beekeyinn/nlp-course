// Module-only edit helpers: capped free text, editable document/sentence list with Undo, "word count" pairs. Everything generic lives in js/ui/forms.js.
import { WORD } from "../../core/text.js";
import { h } from "../../ui/dom.js";
import { button, setDisabled, textInput } from "../../ui/forms.js";

/** Free-text cap (words). Each box can feed an n x n table, so size is bounded. */
export const MAX_WORDS = 40;
export const CAP_HINT = `Each box keeps up to ${MAX_WORDS} words.`;

/** text cut after its MAX_WORDS-th word; same text when short. */
export function capWords(text, max = MAX_WORDS) {
  let n = 0;
  for (const m of String(text).matchAll(WORD)) if (++n === max) return text.slice(0, m.index + m[0].length);
  return text;
}

/** forms.textInput that trims itself to MAX_WORDS words. onInput gets the trimmed text. */
export function cappedInput(value, aria, onInput, attrs = {}) {
  const input = textInput(value, aria, null, attrs);
  input.addEventListener("input", () => {
    const t = capWords(input.value);
    if (t !== input.value) input.value = t;
    onInput(t);
  });
  return input;
}

/** "cat 3, dog 2". */
export const pairs = (names, values) => names.map((w, i) => `${w} ${values[i]}`).join(", ");

/** Inline Undo for a destructive change. offer(text, restore) announces it until used or replaced. */
function undoBar() {
  // role=status: one-off message on remove, never per keystroke.
  const msg = h("span", { role: "status", class: "undo-msg" });
  let restore = null;
  const btn = button("Undo", () => {
    const run = restore;
    clear();
    run?.();
  });
  btn.hidden = true;
  function clear() {
    restore = null;
    msg.textContent = "";
    btn.hidden = true;
  }
  return {
    el: h("div", { class: "undo-bar" }, msg, btn),
    clear,
    offer(text, fn) {
      restore = fn;
      msg.textContent = text;
      btn.hidden = false;
    },
  };
}

/**
 * Editable list of capped text inputs (one per document or sentence). -> { el, draw(items) }.
 * Add/Remove stay within [min, max] through aria-disabled (focus survives), not `disabled`. Remove offers Undo.
 */
export function listEditor({ label, min, max, onChange, placeholder }) {
  const list = h("div", { class: "doc-list" });
  const undo = undoBar();
  let items = [];
  const addBtn = button(`Add ${label.toLowerCase()}`, () => {
    undo.clear();
    change([...items, ""], items.length);
  });
  const delBtn = button(`Remove last ${label.toLowerCase()}`, () => {
    const [n, text] = [items.length, items[items.length - 1]];
    change(items.slice(0, -1));
    undo.offer(`Removed ${label.toLowerCase()} ${n}.`, () => change([...items, text], items.length));
  });
  function draw(next, focusAt) {
    items = next.slice();
    list.replaceChildren(
      ...items.map((text, i) =>
        h("div", { class: "doc-row" }, h("label", { class: "fld-l" }, `${label} ${i + 1}`, cappedInput(text, `${label} ${i + 1}`, (v) => ((items[i] = v), onChange(items.slice())), { placeholder }))),
      ),
    );
    setDisabled(addBtn, items.length >= max);
    setDisabled(delBtn, items.length <= min);
    if (focusAt != null) list.querySelectorAll("input")[focusAt]?.focus();
  }
  function change(next, focusAt) {
    draw(next, focusAt);
    onChange(items.slice());
  }
  return {
    el: h("div", { class: "doc-editor" }, list, h("div", { class: "ctl-row" }, addBtn, delBtn), h("p", { class: "fld-note" }, CAP_HINT), undo.el),
    draw,
  };
}
