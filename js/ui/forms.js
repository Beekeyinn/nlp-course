// Shared form controls (ctx.forms). One source for the helpers every module copied into its ui.js.
// Signatures accept every legacy call style, so a module repoints by changing the import only.
import { h, uid, watchOverflow } from "./dom.js";
import { speakTex } from "./mathtext.js";

// aria text: $tex$ spans spoken
const spoken = (s) => (typeof s === "string" ? s.replace(/\$([^$]*)\$/g, (_, t) => speakTex(t)) : s);

// ---- validation and stale marking ----

/** Nearest figure or section holding el: the scope whose outputs go stale when an input is invalid. */
const scopeOf = (el) => el.closest("[data-visual], [data-section]") ?? el.closest(".module") ?? el.parentElement;

/** [data-stale] on scope while any input inside is aria-invalid. CSS dims its [data-output]s. */
function syncStale(el) {
  const scope = scopeOf(el);
  if (scope) scope.toggleAttribute("data-stale", Boolean(scope.querySelector('[aria-invalid="true"]')));
}

/** Error slot for one input (or one shared slot for a matrix). Lazy `.fld-err` after the input. */
function errorSlot(input, shared) {
  let el = shared ?? null;
  const describe = (on) => {
    if (!el) return;
    const ids = (input.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((x) => x && x !== el.id);
    if (on) ids.push(el.id);
    if (ids.length) input.setAttribute("aria-describedby", ids.join(" "));
    else input.removeAttribute("aria-describedby");
  };
  return {
    // alert=true only on commit (change event): announced once, never per keystroke.
    show(msg, alert) {
      if (!el) {
        el = h("span", { class: "fld-err", id: uid("err"), hidden: true });
        input.after(el);
      }
      if (alert) {
        el.setAttribute("role", "alert");
        el.textContent = "";
      } else el.removeAttribute("role");
      el.textContent = msg;
      el.hidden = false;
      input.setAttribute("aria-invalid", "true");
      describe(true);
      syncStale(input);
    },
    clear() {
      input.removeAttribute("aria-invalid");
      describe(false);
      // shared slot stays while another entry is still invalid
      if (el && !(shared && el.parentElement?.querySelector('[aria-invalid="true"]'))) {
        el.hidden = true;
        el.textContent = "";
        el.removeAttribute("role");
      }
      syncStale(input);
    },
  };
}

const range = (min, max) =>
  min != null && max != null ? `from ${min} to ${max}` : min != null ? `of at least ${min}` : max != null ? `of at most ${max}` : "";

/** numInput(value, aria, onInput, {step="any", min, max, integer, err, ...attrs}) -> <input type=number data-live>; other keys become attributes. */
// onInput: valid in-range numbers only. Invalid: `.fld-err` (alert once on change) + [data-stale] on [data-visual]; err = shared slot.
export function numInput(value, aria, onInput, { step = "any", min, max, integer = false, err, ...attrs } = {}) {
  const input = h("input", {
    type: "number",
    step: integer && step === "any" ? "1" : String(step),
    min: min == null ? null : String(min),
    max: max == null ? null : String(max),
    inputmode: integer ? "numeric" : "decimal",
    value: String(value),
    "aria-label": spoken(aria),
    "data-live": true,
    ...attrs,
  });
  const slot = errorSlot(input, err);
  let last = Number(value);
  const problem = () => {
    const v = input.valueAsNumber;
    if (!Number.isFinite(v)) return input.value === "" ? "Enter a number." : "That is not a number.";
    if ((min != null && v < Number(min)) || (max != null && v > Number(max))) return `Enter a number ${range(min, max)}.`;
    if (integer && !Number.isInteger(v)) return "Enter a whole number.";
    return null;
  };
  const stale = () => ` Results still use ${last}.`;
  input.addEventListener("input", () => {
    if (problem()) return; // wait for commit; a half-typed "-" or "1e" is not an error yet
    last = input.valueAsNumber;
    slot.clear();
    onInput?.(last);
  });
  input.addEventListener("change", () => {
    const msg = problem();
    if (msg) slot.show(`${aria ? `${aria}: ` : ""}${msg}${stale()}`, true);
    else slot.clear();
  });
  return input;
}

/** Set a numInput's shown value from code (does not fire onInput); clears its error. */
export function setNum(input, v) {
  input.value = String(v);
  input.removeAttribute("aria-invalid");
  input.dispatchEvent(new Event("change")); // re-validates: clears slot and stale mark
}

// ---- single fields ----

/** Hint line under a field, linked by aria-describedby. */
const hintFor = (input, text) => {
  const el = h("p", { class: "fld-hint", id: uid("hint") }, text);
  input.setAttribute("aria-describedby", [input.getAttribute("aria-describedby"), el.id].filter(Boolean).join(" "));
  return el;
};

/** Labelled number field. -> { el, input, sync(v) }. Same opts as numInput plus hint. sync sets without firing onInput. */
export function numField(label, value, onInput, { hint, ...opts } = {}) {
  const id = uid("nf");
  const input = numInput(value, label, onInput, opts);
  input.id = id;
  input.removeAttribute("aria-label"); // visible <label> names it
  const note = hint ? hintFor(input, hint) : null;
  return {
    el: h("div", { class: "fld" }, h("label", { class: "fld-l", for: id }, label), input, note),
    input,
    sync: (v) => input.valueAsNumber !== v && setNum(input, v),
  };
}

/** Legacy: <label class="fld"><span>label</span> input</label> wrapping a numInput. Returns the label. attrs: numInput opts. */
export const field = (label, value, onInput, attrs) =>
  h("label", { class: "fld" }, h("span", { class: "fld-l" }, label), numInput(value, label, onInput, attrs));

/**
 * textInput(value, aria, onInput, {placeholder, lang, maxLength, ...attrs}) -> <input type=text data-live>.
 * onInput gets the raw string. Any text is valid (blank means empty).
 */
export function textInput(value, aria, onInput, attrs = {}) {
  const input = h("input", { type: "text", value, "aria-label": spoken(aria), "data-live": true, autocomplete: "off", spellcheck: "false", ...attrs });
  input.addEventListener("input", () => onInput?.(input.value));
  return input;
}

/** textField(label, value, onInput, {wide=false, lang, placeholder, maxLength, hint} | wide:boolean) -> { el, input, sync(v) }. */
export function textField(label, value, onInput, opts = {}) {
  const { wide = false, hint, maxLength, ...attrs } = typeof opts === "boolean" ? { wide: opts } : opts;
  const id = uid("tx");
  const input = textInput(value, label, onInput, { ...attrs, maxlength: maxLength });
  input.id = id;
  input.removeAttribute("aria-label");
  const note = hint || maxLength ? hintFor(input, hint ?? `Up to ${maxLength} characters.`) : null;
  return {
    el: h("div", { class: `fld${wide ? " fld-wide" : ""}` }, h("label", { class: "fld-l", for: id }, label), input, note),
    input,
    sync: (v) => input.value !== v && (input.value = v),
  };
}

/** areaField(label, value, onInput, rows=6 | {rows, maxLength, hint}) -> { el, input, sync(v) }. maxLength shows a visible "Up to N characters" hint. */
export function areaField(label, value, onInput, opts = 6) {
  const { rows = 6, maxLength, hint } = typeof opts === "number" ? { rows: opts } : opts;
  const id = uid("ta");
  const input = h("textarea", { id, rows: String(rows), spellcheck: "false", maxlength: maxLength, "data-live": true });
  input.value = value;
  input.addEventListener("input", () => onInput?.(input.value));
  const note = hint || maxLength ? hintFor(input, hint ?? `Up to ${maxLength} characters.`) : null;
  return {
    el: h("div", { class: "fld fld-wide" }, h("label", { class: "fld-l", for: id }, label), input, note),
    input,
    sync: (v) => input.value !== v && (input.value = v),
  };
}

/** rangeField(label, {min, max, step=1, value, show=String, hint}, onInput) -> { el, input, out, sync(v), set, setValue, show, setMax(m), setMin(m) }. */
// <output> aria-live=off, slider aria-valuetext. sync/set/setValue/show = one fn (legacy names), no onInput.
export function rangeField(label, { min, max, step = 1, value, show = String, hint }, onInput) {
  const id = uid("rg");
  const out = h("output", { for: id, class: "rg-out", "aria-live": "off" }, String(show(value)));
  const input = h("input", { type: "range", id, min, max, step, value, "data-live": true });
  const paint = (v) => {
    out.textContent = String(show(Number(v)));
    input.setAttribute("aria-valuetext", out.textContent);
  };
  paint(value);
  input.addEventListener("input", () => {
    paint(input.value);
    onInput?.(Number(input.value));
  });
  const sync = (v) => {
    input.value = String(v);
    paint(v);
  };
  const note = hint ? hintFor(input, hint) : null;
  return {
    el: h("div", { class: "fld fld-rg" }, h("label", { class: "fld-l", for: id }, label), h("span", { class: "rg-row" }, input, out), note),
    input,
    out,
    sync,
    set: sync,
    setValue: sync,
    show: sync,
    setMax(m) {
      input.max = String(m);
      if (Number(input.value) > m) sync(m);
    },
    setMin(m) {
      input.min = String(m);
      if (Number(input.value) < m) sync(m);
    },
  };
}

/** Normalise [value, text] | {value, text} | "text" to <option>. */
const optionEl = (o, selected) => {
  const [v, t] = Array.isArray(o) ? o : typeof o === "object" ? [o.value, o.text] : [o, o];
  return h("option", { value: v, selected: String(v) === String(selected) }, t);
};

/** selectField(label, options, value, onChange, {hint}) -> { el, select, setOptions(options, value), sync(v) }. options: [[value, text]]. */
export function selectField(label, options, value, onChange, { hint } = {}) {
  const id = uid("sl");
  const select = h("select", { id, "data-live": true });
  const setOptions = (opts, v) => select.replaceChildren(...opts.map((o) => optionEl(o, v)));
  setOptions(options, value);
  select.addEventListener("change", () => onChange?.(select.value));
  const note = hint ? hintFor(select, hint) : null;
  return { el: h("div", { class: "fld" }, h("label", { class: "fld-l", for: id }, label), select, note), select, setOptions, sync: (v) => (select.value = String(v)) };
}

/** checkField(label, checked, onChange) -> { el, input, sync(v) }. */
export function checkField(label, checked, onChange) {
  const id = uid("cb");
  const input = h("input", { type: "checkbox", id, class: "check", checked, "data-live": true });
  input.addEventListener("change", () => onChange?.(input.checked));
  return { el: h("div", { class: "fld fld-cb" }, input, h("label", { for: id }, label)), input, sync: (v) => (input.checked = Boolean(v)) };
}

// ---- layout ----

/** Horizontal control strip (wraps). */
export const controls = (...kids) => h("div", { class: "ctl-row" }, ...kids);

/** Sideways-scrolling wrapper: role=group, named always; tabindex=0 only while it actually overflows. tableWrap is the legacy name. */
export function scrollRegion(label, ...kids) {
  return watchOverflow(h("div", { class: "scroll-region" }, ...kids), label, { persistent: true });
}
export const tableWrap = scrollRegion;

/** matrixEditor(label, M, {cls, name=label, onChange, rowLabels, min, max, step, integer}) -> <div class="mat-ed">; el.sync(M), el.inputs (row-major). */
// M flat -> onChange(flat copy); nested -> nested copy. One shared error line. sync skips focused input.
export function matrixEditor(label, M, { cls = "", name = label, onChange, rowLabels = null, ...opts } = {}) {
  const vec = !Array.isArray(M[0]);
  const cur = (vec ? [M] : M).map((r) => r.slice());
  const grid = h("div", { class: `mat ${cls}`.trim(), style: `--cols:${cur[0].length}`, role: "group", "aria-label": name });
  const err = h("span", { class: "fld-err", id: uid("err"), hidden: true });
  const inputs = [];
  cur.forEach((r, i) =>
    r.forEach((v, j) => {
      const where = rowLabels ? `${name} ${rowLabels[i]}, entry ${j + 1}` : vec ? `${name} entry ${j + 1}` : `${name} row ${i + 1}, entry ${j + 1}`;
      const input = numInput(
        v,
        where,
        (x) => {
          cur[i][j] = x;
          onChange?.(vec ? cur[0].slice() : cur.map((q) => q.slice()));
        },
        { ...opts, err },
      );
      inputs.push(input);
      grid.append(input);
    }),
  );
  const el = h("div", { class: "mat-ed" }, h("span", { class: `fld-l ${cls}`.trim() }, label), grid, err);
  el.inputs = inputs;
  el.sync = (next) => {
    const rows = vec ? [next] : next;
    rows.forEach((r, i) => r.forEach((v, j) => (cur[i][j] = v)));
    inputs.forEach((input, k) => {
      const v = rows[Math.floor(k / cur[0].length)][k % cur[0].length];
      if (document.activeElement !== input && input.valueAsNumber !== v) setNum(input, v);
    });
  };
  return el;
}

// ---- buttons ----

/**
 * button(label, onclick, {primary, cls, aria} | cls:string) -> <button type=button>.
 * Honours aria-disabled (see setDisabled): the click is dropped while it is "true".
 */
export function button(label, onclick, opt = {}) {
  const o = typeof opt === "string" ? { cls: opt } : opt;
  const cls = o.cls ?? (o.primary ? "btn btn-primary" : "btn");
  const el = h("button", { type: "button", class: cls, "aria-label": o.aria }, label);
  el.addEventListener("click", (e) => {
    if (el.getAttribute("aria-disabled") === "true") return;
    onclick?.(e);
  });
  return el;
}

/** Disable a button without losing focus: aria-disabled (not `disabled`), styled by .btn[aria-disabled]. Pair with button(). */
export function setDisabled(el, on) {
  el.setAttribute("aria-disabled", String(Boolean(on)));
}

/** toggleButton(label | [off, on], onChange, {pressed, cls}) -> { el, get(), set(on, {silent}) }. */
// String label: constant text + aria-pressed. Array: text swaps, no aria-pressed. Never both.
export function toggleButton(label, onChange, { pressed = false, cls = "btn" } = {}) {
  const swap = Array.isArray(label);
  let on = Boolean(pressed);
  const el = h("button", { type: "button", class: cls });
  const paint = () => {
    el.textContent = swap ? label[on ? 1 : 0] : label;
    if (!swap) el.setAttribute("aria-pressed", String(on));
  };
  const set = (next, { silent = false } = {}) => {
    on = Boolean(next);
    paint();
    if (!silent) onChange?.(on);
  };
  el.addEventListener("click", () => set(!on));
  paint();
  return { el, get: () => on, set };
}
