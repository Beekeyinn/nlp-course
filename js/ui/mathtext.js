// Inline maths for plain strings: $...$ -> KaTeX, \$ -> literal dollar. Output is text nodes + KaTeX spans; strings never reach innerHTML.
// Text without "$" comes back as one text node, so old plain strings render identically.
import { h } from "./dom.js";
import { tex } from "./katex.js";
import { splitMath, speakTex } from "../shared/mathtext-core.js";

export { splitMath, speakTex };

// Text nodes this module wrote. mathify skips them, so a literal "$" it produced is never re-read as the start of a new $...$.
const DONE = new WeakSet();

const hasMath = (s) => splitMath(s).some((p) => p.math);

// pieces -> fragment; plain pieces are registered in DONE.
function render(pieces) {
  const frag = document.createDocumentFragment();
  for (const p of pieces) {
    if (p.math) frag.append(tex(h("span", { class: "chk-math" }), p.text));
    else {
      const t = document.createTextNode(p.text);
      DONE.add(t);
      frag.append(t);
    }
  }
  return frag;
}

/** mathText(str) -> DocumentFragment: plain text with each $tex$ segment rendered by KaTeX (class chk-math, inline). */
export const mathText = (str) => render(splitMath(str));

/**
 * mathify(el): convert text nodes that hold a real $tex$ pair (html/textContent output of other builders). Skips KaTeX output, inputs, scripts.
 * A bare "$", a lone "\$" or text it already wrote is left alone, so a MutationObserver calling this cannot loop on its own output.
 */
export function mathify(el) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (!DONE.has(n) && n.nodeValue.includes("$") && hasMath(n.nodeValue) && !n.parentElement?.closest(".katex, .chk-math, input, textarea, script, style") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) n.replaceWith(mathText(n.nodeValue));
}

/** spokenText(el) -> string for aria captions: each KaTeX formula becomes speakTex(its TeX annotation) (fallback: MathML text); the visual layer is dropped, so formulas are read once. */
export function spokenText(el) {
  const c = el.cloneNode(true);
  c.querySelectorAll(".katex").forEach((k) => {
    const a = k.querySelector("annotation");
    k.replaceWith(document.createTextNode(` ${a ? speakTex(a.textContent) : (k.querySelector(".katex-mathml")?.textContent ?? "")} `));
  });
  c.querySelectorAll(".katex-html, annotation").forEach((n) => n.remove());
  return c.textContent.replace(/\s+/g, " ").trim();
}

// mathify el now and after every later change. Disconnect while converting so own edits never re-enter.
export function watchMath(el) {
  const opts = { childList: true, subtree: true, characterData: true };
  const obs = new MutationObserver(run);
  function run() {
    obs.disconnect();
    mathify(el);
    obs.observe(el, opts);
  }
  run();
}
