// Template scaffolding + exam helpers. Content args marked `html` are trusted authoring strings.
import { parseNumbersAll } from "../core/answers.js";
import { h, uid } from "./dom.js";
import { fmtAny } from "./format.js";
import { formula, tex } from "./katex.js";

export const SECTION_TITLES = {
  idea: "The idea",
  lab: "Interactive lab",
  dataflow: "Data flow",
  stepper: "Step through the numbers",
  theory: "Core theory",
  exam: "Exam-style problem",
  trainer: "10-mark answer trainer",
  pitfalls: "Pitfalls",
  cyu: "Check your understanding",
  python: "Python bridge",
  research: "Research depth",
};
const TITLES = SECTION_TITLES;
const ORDER = Object.keys(TITLES); // contract order
const COLLAPSED = new Set(["python", "research"]); // contract: start closed

// Short labels for the page nav bar. A custom section title overrides them.
const NAV_LABEL = {
  idea: "Idea",
  lab: "Lab",
  dataflow: "Data flow",
  stepper: "Stepper",
  theory: "Theory",
  exam: "Exam",
  trainer: "Trainer",
  pitfalls: "Pitfalls",
  cyu: "Check",
  python: "Python",
  research: "Research",
};

/** One template section ([data-section=id]); python/research become <details>. Returns the body element. data-nav-label feeds the page nav. */
export function section(root, id, title = TITLES[id]) {
  const hid = uid("sec");
  const body = h("div", { class: "sec-body" });
  const head = h("h2", { id: hid }, title);
  const nav = title !== TITLES[id] || !NAV_LABEL[id] ? title : NAV_LABEL[id];
  root.append(
    COLLAPSED.has(id)
      ? h("details", { class: "section", "data-section": id, "data-nav-label": nav }, h("summary", {}, head), body)
      : h("section", { class: "section", "data-section": id, "data-nav-label": nav, "aria-labelledby": hid }, head, body),
  );
  return body;
}

/** All template sections in contract order -> { idea: bodyEl, lab: bodyEl, ... }. skip: ids to omit; titles: overrides. */
export function scaffold(root, { skip = [], titles = {} } = {}) {
  return Object.fromEntries(ORDER.filter((id) => !skip.includes(id)).map((id) => [id, section(root, id, titles[id])]));
}

/** Intuition box ([data-intuition], max 80 words). */
export const intuition = (parent, html) => parent.appendChild(h("aside", { class: "intuition", "data-intuition": "", "aria-label": "Intuition", html }));

/** Visible explanatory paragraph ([data-prose]; counts toward the 350-word budget). */
export const prose = (parent, html) => parent.appendChild(h("p", { "data-prose": "", html }));

/** Figure wrapper ([data-visual=kind]). Returns the body to draw into. A title becomes a level-2 page-nav entry. */
export function visual(parent, kind, { title, caption } = {}) {
  const body = h("div", { class: "visual-body" });
  parent.append(h("figure", { class: "visual", "data-visual": kind }, title ? h("h3", {}, title) : null, body, caption ? h("figcaption", {}, caption) : null));
  return body;
}

/** Collapsed <details> panel (default summary "Show derivation"). Returns the body element. Level-2 page-nav entry. */
export function collapsible(parent, summary = "Show derivation", { open = false } = {}) {
  const body = h("div", { class: "sec-body" });
  parent.append(h("details", { class: "collapsible", open }, h("summary", {}, summary), body));
  return body;
}

// ---- answer key (collapsed by default) ----

/** answerKey(parent, {title="Answer key", hint, open=false}) -> {el, body}. Native <details>: closed until opened, so practice is not spoiled. Put the live key in body. */
export function answerKey(parent, { title = "Answer key", hint = "Try the problem first, then open this.", open = false } = {}) {
  const body = h("div", { class: "ak-body" });
  const el = h("details", { class: "answer-key", open }, h("summary", {}, title), hint ? h("p", { class: "ak-h" }, hint) : null, body);
  parent.append(el);
  return { el, body };
}

// ---- tabs ----

/** tabs(parent, {label, tabs:[{label, panel: Element}], initial=0, onSelect(i)}) -> {el, select(i), index}. ARIA tabs: arrows/Home/End, roving tabindex, auto-activate. Appends strip then panels. */
export function tabs(parent, { label, tabs: items, initial = 0, onSelect } = {}) {
  const base = uid("tabs");
  let sel = -1;
  const btns = items.map((t, i) =>
    h("button", { type: "button", class: "btn seg-btn", role: "tab", id: `${base}-t${i}`, onclick: () => select(i, false) }, t.label),
  );
  items.forEach((t, i) => {
    t.panel.id ||= `${base}-p${i}`;
    t.panel.setAttribute("role", "tabpanel");
    t.panel.setAttribute("aria-labelledby", btns[i].id);
    btns[i].setAttribute("aria-controls", t.panel.id);
  });
  function select(i, focus) {
    sel = i;
    btns.forEach((b, k) => {
      b.setAttribute("aria-selected", String(k === i));
      b.tabIndex = k === i ? 0 : -1;
    });
    items.forEach((t, k) => (t.panel.hidden = k !== i));
    if (focus) btns[i].focus();
    onSelect?.(i);
  }
  const list = h("div", { class: "seg", role: "tablist", "aria-label": label }, ...btns);
  list.addEventListener("keydown", (e) => {
    const n = items.length;
    const at = btns.indexOf(document.activeElement);
    const to = { ArrowRight: (at + 1) % n, ArrowLeft: (at - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined || at < 0) return;
    e.preventDefault();
    select(to, true);
  });
  const el = h("div", { class: "tabs" }, list, ...items.map((t) => t.panel));
  parent.append(el);
  select(Math.min(Math.max(0, initial), items.length - 1), false);
  return {
    el,
    select: (i) => select(i, false),
    get index() {
      return sel;
    },
  };
}

// ---- multiple choice ----

/** choice(parent, {q, options:[{text, ok?, why?}], why}) -> form. q and text are trusted HTML. Feedback clears when the pick changes. */
export function choice(parent, { q, options, why = "" }) {
  const name = uid("cyu");
  const res = h("p", { class: "ck-result", role: "status" });
  const radios = options.map((_, i) => h("input", { type: "radio", name, id: `${name}-${i}`, value: String(i) }));
  const clear = () => {
    res.className = "ck-result";
    res.textContent = "";
  };
  const form = h(
    "form",
    {
      class: "choice",
      onchange: clear,
      onsubmit: (e) => {
        e.preventDefault();
        const i = radios.findIndex((r) => r.checked);
        if (i < 0) {
          res.className = "ck-result is-bad";
          res.textContent = "Choose an answer first.";
          return;
        }
        const ok = Boolean(options[i].ok);
        const text = options[i].why ?? why;
        res.className = `ck-result ${ok ? "is-ok" : "is-bad"}`;
        res.textContent = `${ok ? "Correct." : "Not yet."} ${text}`.trim();
        form.dispatchEvent(new CustomEvent("answered", { detail: { ok }, bubbles: true })); // Check page tallies these
      },
    },
    h("fieldset", {}, h("legend", { html: q }), ...options.map((o, i) => h("div", { class: "opt" }, radios[i], h("label", { for: `${name}-${i}`, html: o.text })))),
    h("button", { type: "submit", class: "btn btn-primary" }, "Check"),
    res,
  );
  parent.append(form);
  return form;
}

// ---- exam checker ----

/** checkAnswer(input, expected, tol=1e-3): input string or numbers, expected number|nested numbers|function. DOM-free. */
// Returns {ok, results:[{ok,got,want,diff}], got, want, error?}; tolerance is absolute per number.
// String input: parseNumbersAll (thousands commas, fractions, %, unicode minus); reading with the expected length wins.
export function checkAnswer(input, expected, tol = 1e-3) {
  const want = [].concat(typeof expected === "function" ? expected() : expected).flat(Infinity);
  let got;
  if (typeof input === "string") {
    const readings = parseNumbersAll(input);
    got = readings.find((r) => r.length === want.length) ?? readings[0];
  } else got = [].concat(input).flat(Infinity);
  const fail = (error) => ({ ok: false, error, results: [], got, want });
  if (!got.length || got.some(Number.isNaN)) return fail("Enter numbers separated by commas.");
  if (got.length !== want.length) return fail(`Expected ${want.length} number${want.length > 1 ? "s" : ""}, got ${got.length}.`);
  const results = want.map((w, i) => ({ want: w, got: got[i], diff: Math.abs(got[i] - w), ok: Math.abs(got[i] - w) <= tol }));
  return { ok: results.every((r) => r.ok), results, got, want };
}

/** checker(root, {label, expected, tol=1e-3, steps=[]}): answer box + "Reveal next step". Returns the form element. */
// expected: number|numbers|function (evaluated at check time, keeps answers live). step: html string | {text, tex} | function.
export function checker(root, { label, expected, tol = 1e-3, steps = [] }) {
  const id = uid("ck");
  const input = h("input", { type: "text", id, class: "ck-input", autocomplete: "off", spellcheck: "false", "aria-describedby": `${id}-hint ${id}-res` });
  const result = h("p", { class: "ck-result", id: `${id}-res`, role: "status" });
  const list = h("ol", { class: "ck-steps", "aria-live": "polite" });
  const items = [...steps, () => `<strong>Answer:</strong> ${fmtAny([].concat(typeof expected === "function" ? expected() : expected).flat(Infinity))}`];
  let shown = 0;

  const reveal = h("button", { type: "button", class: "btn", "aria-disabled": "false", onclick: () => showNext() }, "Reveal next step");
  const labelFor = () => (shown >= items.length ? "All steps shown" : shown === items.length - 1 ? "Reveal answer" : "Reveal next step");
  reveal.textContent = labelFor();

  function showNext() {
    if (shown >= items.length) return; // aria-disabled, not disabled: keeps keyboard focus
    let item = items[shown++];
    if (typeof item === "function") item = item();
    const li = h("li", { html: typeof item === "string" ? item : item.text ?? "" });
    if (item.tex) tex(li.appendChild(h("div", { class: "st-latex" })), item.tex, { display: true });
    list.append(li);
    reveal.textContent = labelFor();
    reveal.setAttribute("aria-disabled", String(shown >= items.length));
  }

  function verify() {
    const r = checkAnswer(input.value, expected, tol);
    const bad = r.results.map((x, i) => (x.ok ? null : `#${i + 1}`)).filter(Boolean);
    result.className = `ck-result ${r.ok ? "is-ok" : "is-bad"}`;
    result.textContent = r.ok
      ? `Correct: within ±${tol}.`
      : r.error ?? `Not yet: ${bad.join(", ")} ${bad.length > 1 ? "are" : "is"} off by more than ${tol}.`;
    if (!r.error) form.dispatchEvent(new CustomEvent("answered", { detail: { ok: r.ok }, bubbles: true })); // unparsable input is not an answer
  }

  // Editing after a check: old verdict no longer describes the box.
  input.addEventListener("input", () => {
    if (!result.textContent) return;
    result.className = "ck-result";
    result.textContent = "";
  });

  const form = h(
    "form",
    { class: "checker", "data-checker": "", onsubmit: (e) => (e.preventDefault(), verify()) },
    h("label", { for: id }, label),
    h("p", { class: "ck-hint", id: `${id}-hint` }, `Numbers separated by commas. Tolerance ±${tol}.`),
    h("div", { class: "ck-row" }, input, h("button", { type: "submit", class: "btn btn-primary" }, "Check"), reveal),
    result,
    list,
  );
  root.append(form);
  return form;
}

// ---- 10-mark answer trainer ----

const clock = (ms) => {
  const t = Math.ceil(Math.max(0, ms) / 1000);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

/** answerTrainer(root, {modelAnswer:[{part, text, marks, tex?, inWords?, earn?}], mistakes:[html], minutes=18, hideWhileTiming=true}) -> {el, destroy}. */
// Tabs model answer | marking scheme. Timer running: model answer hidden; pause/reset/time-up show it.
// Time-up: role=alert. Run/pause: polite sr-only status.
export function answerTrainer(root, { modelAnswer, mistakes = [], minutes = 18, hideWhileTiming = true }) {
  const total = modelAnswer.reduce((a, p) => a + p.marks, 0);
  const full = minutes * 60000;
  let remaining = full;
  let endAt = 0;
  let timer = 0;

  const out = h("output", { class: "tr-clock", role: "timer", "aria-live": "off", "aria-label": "Time remaining" }, clock(full));
  const alert = h("p", { class: "tr-alert", role: "alert" });
  const status = h("p", { class: "sr-only", role: "status" });
  const toggle = h("button", { type: "button", class: "btn", "data-ctl": "timer-toggle", onclick: () => (timer ? stop(true) : start()) }, "Start timer");
  const resetBtn = h("button", { type: "button", class: "btn", "data-ctl": "timer-reset", onclick: () => reset() }, "Reset");

  const answer = h(
    "div",
    { class: "tr-answer" },
    ...modelAnswer.map((p) => {
      const body = h("div", { class: "tr-body", html: p.text });
      if (p.tex) formula(body, p.tex, p.inWords ?? "—");
      return h("section", { class: "tr-part" }, h("h4", {}, p.part, h("span", { class: "marks" }, `${p.marks} mark${p.marks > 1 ? "s" : ""}`)), body);
    }),
  );
  const note = h("p", { class: "tr-hold", hidden: true }, "The model answer is hidden while the timer runs. Write your answer first. Pause or reset the timer to compare.");
  const answerView = h("div", { class: "tr-view" }, note, answer);
  const scheme = h(
    "div",
    { class: "tr-scheme tr-view" },
    h("p", { class: "tr-split" }, `Marks split: ${modelAnswer.map((p) => p.marks).join(" / ")} = ${total}`),
    h(
      "table",
      { class: "tr-table" },
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Part"), h("th", { scope: "col" }, "Marks"), h("th", { scope: "col" }, "Earned by"))),
      h("tbody", {}, ...modelAnswer.map((p) => h("tr", {}, h("th", { scope: "row" }, p.part), h("td", {}, String(p.marks)), h("td", { html: p.earn ?? "" })))),
      h("tfoot", {}, h("tr", {}, h("th", { scope: "row" }, "Total"), h("td", {}, String(total)), h("td"))),
    ),
  );

  // Hide rule: model answer only, only on its own tab, only while timing.
  const paintHold = () => {
    const hold = hideWhileTiming && Boolean(timer);
    answer.hidden = hold;
    note.hidden = !hold;
  };

  function stop(announce = false) {
    clearInterval(timer);
    timer = 0;
    toggle.textContent = "Resume timer";
    paintHold();
    if (announce) status.textContent = "Timer paused. Model answer shown.";
  }
  function start() {
    if (remaining <= 0) reset();
    alert.textContent = "";
    endAt = Date.now() + remaining;
    toggle.textContent = "Pause timer";
    timer = setInterval(() => {
      if (!root.isConnected) return stop();
      remaining = endAt - Date.now();
      out.textContent = clock(remaining);
      if (remaining <= 0) {
        stop();
        toggle.textContent = "Start timer";
        alert.textContent = `Time is up: ${minutes} minutes used. Stop writing and check your marks.`;
      }
    }, 250);
    paintHold();
    status.textContent = hideWhileTiming ? "Timer running. Model answer hidden." : "Timer running.";
  }
  function reset() {
    stop();
    remaining = full;
    out.textContent = clock(full);
    alert.textContent = "";
    toggle.textContent = "Start timer";
  }

  // tabs() builds into a scratch node; its strip and panels are re-parented into the trainer layout.
  const scratch = h("div");
  const strip = tabs(scratch, { label: "Trainer view", tabs: [{ label: "Model answer", panel: answerView }, { label: "Marking scheme", panel: scheme }] });
  const trainer = h(
    "div",
    { class: "trainer", "data-trainer": "" },
    h("div", { class: "tr-bar" }, strip.el.firstElementChild, h("div", { class: "tr-timer" }, out, toggle, resetBtn)),
    alert,
    status,
    ...[...strip.el.children],
    mistakes.length ? h("div", { class: "tr-mistakes" }, h("h4", {}, "Mistakes that lose marks"), h("ul", {}, ...mistakes.map((m) => h("li", { html: m })))) : null,
  );
  root.append(trainer);
  paintHold();
  return { el: trainer, destroy: () => clearInterval(timer) };
}
