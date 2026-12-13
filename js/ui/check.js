// Check page builder: ctx.check(root, spec). Questions reuse sections.choice / sections.checker; no new input widgets.
// Result "n of m" is kept per topic and shown in the sidebar; it never counts toward unit progress.
import { h, uid } from "./dom.js";
import { button } from "./forms.js";
import { checker, choice } from "./sections.js";
import { progress } from "./progress.js";
import { mathify, watchMath } from "./mathtext.js";

// "Question text? (2 numbers: a, b)" -> stem "Question text?", label "Answer (2 numbers: a, b)"; no trailing hint: label "Answer".
function splitStem(full) {
  const m = full.match(/^([\s\S]*?)\s*\(([^()]*\bnumbers?\b[^()]*)\)\s*$/);
  return m ? { stem: m[1], label: `Answer (${m[2]})` } : { stem: full, label: "Answer" };
}

// buildCheck(root, { topicId, intro?, questions }) -> { retry() }. questions (5 to 6): { type: "choice", q, options: [{ text, ok?, why? }], why? }
// or { type: "checker", label, expected, tol?, steps? }: the argument objects of sections.choice / sections.checker.
export function buildCheck(root, { topicId, intro, questions }) {
  const total = questions.length;
  const verdict = new Map(); // question index -> latest ok
  const status = h("p", { class: "chk-summary", role: "status" });
  const missed = h("ul", { class: "chk-missed" });
  const again = button("Try again", () => build(true));
  again.hidden = true;
  const list = h("div", { class: "chk-list" });
  const lede = intro ? h("p", { class: "lede", html: intro }) : null;
  if (lede) mathify(lede);
  root.append(lede, list, h("div", { class: "chk-foot" }, status, missed, again));

  function summarise() {
    const n = verdict.size;
    missed.replaceChildren();
    again.hidden = n < total;
    if (n < total) return void (status.textContent = n ? `${n} of ${total} answered.` : "");
    const right = [...verdict.values()].filter(Boolean).length;
    if (topicId && total > 0) progress.setCheck(topicId, right, total); // no topic (dev page) or no questions: nothing to record
    const wrong = [...verdict].filter(([, ok]) => !ok).map(([i]) => i);
    status.textContent = wrong.length ? `${right} of ${total} correct. Open the answers you missed.` : `${right} of ${total} correct.`;
    for (const i of wrong) {
      missed.append(h("li", {}, button(`Question ${i + 1}`, () => list.children[i].querySelector("h2").focus())));
    }
  }

  function build(focus = false) {
    verdict.clear();
    list.replaceChildren(
      ...questions.map((spec, i) => {
        const body = h("div", { class: "chk-body" });
        if (spec.type === "checker") {
          // stem as regular prose like a choice legend; the bold label is only the short answer prompt (input named by both)
          const { stem, label } = splitStem(spec.label);
          const stemEl = h("p", { class: "chk-stem", id: uid("chk-stem") }, stem);
          body.append(stemEl);
          const form = checker(body, { ...spec, label });
          const lab = form.querySelector("label");
          lab.id = `${stemEl.id}-lab`;
          form.querySelector("input").setAttribute("aria-labelledby", `${stemEl.id} ${lab.id}`);
        } else choice(body, spec);
        watchMath(body);
        // six identical "Check" buttons are indistinguishable in a controls list (WCAG 2.4.6); name keeps the visible word first (2.5.3)
        body.querySelector('button[type="submit"]')?.setAttribute("aria-label", `Check question ${i + 1}`);
        body.addEventListener("answered", (e) => (verdict.set(i, e.detail.ok), summarise()));
        const edited = () => verdict.delete(i) && summarise(); // a changed pick or answer no longer stands
        body.addEventListener("change", edited);
        body.addEventListener("input", edited);
        return h("section", { class: "chk-q" }, h("h2", { tabindex: "-1" }, `Question ${i + 1} of ${total}`), body);
      }),
    );
    summarise();
    if (focus) list.firstElementChild.querySelector("h2").focus();
  }
  build();
  return { retry: () => build(true) };
}
