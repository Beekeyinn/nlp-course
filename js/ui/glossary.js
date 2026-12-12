// Site-wide glossary. Markup: <dfn data-term="softmax">softmax</dfn>.
import { h, uid } from "./dom.js";

const terms = new Map();
const tips = new WeakMap(); // dfn -> tooltip element
let active = null; // dfn whose tip is open
let hideTimer = 0;
let installed = false;

/** Merge { term: "plain-words definition" } into the registry (case-insensitive keys). */
export function registerGlossary(obj) {
  for (const [k, v] of Object.entries(obj ?? {})) terms.set(k.toLowerCase(), v);
}

/** Definition text for a term, or undefined. */
export const definition = (term) => terms.get(String(term).toLowerCase());

// Tip text is filled on show only: hidden prose must not inflate word counts.
function show(dfn) {
  clearTimeout(hideTimer);
  if (active && active !== dfn) hide();
  const tip = tips.get(dfn);
  const term = dfn.dataset.term;
  tip.textContent = definition(term) ?? `No definition registered for "${term}".`;
  tip.hidden = false;
  active = dfn;
  // Fixed positioning from the term's rect; flip above when it would leave the viewport.
  const r = dfn.getBoundingClientRect();
  const w = tip.offsetWidth;
  const flip = r.bottom + tip.offsetHeight > innerHeight && r.top > tip.offsetHeight;
  tip.toggleAttribute("data-flip", flip);
  tip.style.left = `${Math.max(0, Math.min(r.left, innerWidth - w))}px`;
  tip.style.top = `${flip ? r.top - tip.offsetHeight : r.bottom}px`;
}

function hide() {
  if (!active) return;
  const tip = tips.get(active);
  tip.hidden = true;
  tip.textContent = "";
  active = null;
}

const scheduleHide = () => {
  clearTimeout(hideTimer);
  hideTimer = setTimeout(hide, 150); // grace: pointer may move onto the tip (WCAG 1.4.13)
};

function prepare(dfn) {
  if (tips.has(dfn)) return;
  const tip = h("span", { class: "gl-tip", role: "tooltip", id: uid("gl"), hidden: true });
  tips.set(dfn, tip);
  dfn.setAttribute("aria-describedby", tip.id);
  dfn.after(tip);
}

// Only first occurrence of a term per section is a tab stop; repeats stay hoverable. Keeps tab order short.
function retab(all, root) {
  const seen = new Map(); // section el -> Set of terms
  for (const dfn of all) {
    const scope = dfn.closest("[data-section]") ?? root;
    if (!seen.has(scope)) seen.set(scope, new Set());
    const terms2 = seen.get(scope);
    const term = dfn.dataset.term.toLowerCase();
    const first = !terms2.has(term);
    terms2.add(term);
    if (first) dfn.tabIndex = 0;
    else dfn.removeAttribute("tabindex");
  }
}

// One delegated listener set for the whole document.
function install() {
  if (installed) return;
  installed = true;
  const term = (e) => e.target.closest?.("dfn[aria-describedby][data-term]");
  document.addEventListener("pointerover", (e) => {
    const d = term(e);
    if (d) show(d);
    else if (e.target.closest?.(".gl-tip")) clearTimeout(hideTimer);
  });
  document.addEventListener("pointerout", (e) => {
    if (!active || e.relatedTarget?.closest?.(`.gl-tip, dfn[data-term]`)) return;
    if (document.activeElement !== active) scheduleHide();
  });
  document.addEventListener("focusin", (e) => {
    const d = term(e);
    if (d) show(d);
  });
  document.addEventListener("focusout", (e) => {
    if (term(e)) hide();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && active) hide();
  });
}

/** Wire every <dfn data-term> under root, now and when added later. Returns disconnect fn. */
export function attachGlossary(root = document) {
  install();
  let known = -1;
  const scan = () => {
    const all = [...root.querySelectorAll("dfn[data-term]")];
    const fresh = all.filter((d) => !tips.has(d));
    fresh.forEach(prepare);
    if (fresh.length || all.length !== known) retab(all, root);
    known = all.length;
  };
  scan();
  const mo = new MutationObserver(scan);
  mo.observe(root === document ? document.body : root, { childList: true, subtree: true });
  return () => mo.disconnect();
}
