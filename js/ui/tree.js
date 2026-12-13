// Sidebar tree: unit > topic > subject / Check, plus old module pages not yet rebuilt. Plain disclosure buttons, ordinary Tab order (no ARIA tree).
import { focusSection, pageById, redirectFor, subjectsOf, topicById, units } from "../curriculum.js";
import { h, uid } from "./dom.js";
import { progress } from "./progress.js";

const link = (id, ...kids) => h("a", { href: `#/${id}`, "data-id": id }, ...kids);
const done = () => h("span", { class: "nav-done" }, h("span", { class: "sr-only" }, "Studied"));

// Disclosure: button (aria-expanded) controls a hidden panel. Returns { el, btn, panel, open(on) }.
function disclosure(label, meta, panel) {
  const id = uid("tr");
  panel.id = id;
  panel.hidden = true;
  const btn = h("button", { type: "button", class: "tree-toggle", "aria-expanded": "false", "aria-controls": id }, h("span", { class: "tree-name" }, label), meta);
  const open = (on) => {
    btn.setAttribute("aria-expanded", String(on));
    panel.hidden = !on;
  };
  btn.addEventListener("click", () => open(panel.hidden));
  return { el: h("li", {}, btn, panel), btn, panel, open };
}

/**
 * buildTree(host, { legacy }) -> { setCurrent(id), paint(), destroy() }.
 * legacy: old module registry entries; the ones whose unit is not built yet are listed as old pages. Rebuilds nothing on route change.
 */
export function buildTree(host, { legacy }) {
  const unitUI = new Map(); // unit id -> { d, meta, bar }
  const topicUI = new Map(); // topic id -> disclosure
  const list = h("ol", { class: "tree", "aria-labelledby": "nav-heading" });

  for (const u of units) {
    const meta = h("span", { class: "tree-meta" });
    const bar = h("span", { class: "tree-bar", "aria-hidden": "true" }, h("i"));
    const body = h("ol", { class: "tree-topics" });
    const d = disclosure(`Unit ${u.no}: ${u.title}`, h("span", { class: "tree-sub" }, meta, bar), h("div", { class: "tree-panel" }, body));
    d.el.dataset.unit = u.no; // unit accent (base.css)
    unitUI.set(u.id, { d, meta, bar });
    for (const tid of u.topicIds) {
      const t = topicById[tid];
      const subs = h("ol", { class: "tree-subjects" });
      for (const sid of t.subjectIds) {
        const p = pageById[sid];
        subs.append(h("li", {}, link(sid, h("span", { class: "nav-title" }, h("span", { class: "nav-no" }, p.no), " ", p.title), done())));
      }
      subs.append(h("li", {}, link(t.checkId, h("span", { class: "nav-title" }, "Check"), h("span", { class: "nav-meta", "data-check": t.id }))));
      const td = disclosure(`${t.no} ${t.title}`, null, h("div", { class: "tree-panel" }, subs));
      topicUI.set(t.id, td);
      body.append(td.el);
    }
    list.append(unitUI.get(u.id).d.el);
  }

  // Exam focus after Unit 9: same disclosure shape, no progress meta or bar. A one-page group (Overview) is a plain link.
  const focusBody = h("ol", { class: "tree-topics" });
  const fd = disclosure(focusSection.title, h("span", { class: "tree-sub" }, h("span", { class: "tree-meta" }, "Topics and sample papers")), h("div", { class: "tree-panel" }, focusBody));
  fd.el.dataset.unit = focusSection.no; // accent (base.css)
  unitUI.set(focusSection.id, { d: fd });
  for (const tid of focusSection.topicIds) {
    const t = topicById[tid];
    const pageLink = (pid) => h("li", {}, link(pid, h("span", { class: "nav-title" }, pageById[pid].title)));
    if (t.subjectIds.length === 1) focusBody.append(pageLink(t.subjectIds[0]));
    else {
      const td = disclosure(t.title, null, h("div", { class: "tree-panel" }, h("ol", { class: "tree-subjects" }, ...t.subjectIds.map(pageLink))));
      topicUI.set(t.id, td);
      focusBody.append(td.el);
    }
  }
  list.append(fd.el);

  const old = legacy.filter((m) => m.id !== "mock-exam" && !redirectFor(m.id));
  const oldList = h("ol", { class: "nav-list" }, ...old.map((m) => h("li", {}, h("a", { href: `#/${m.id}`, "data-id": m.id }, h("span", { class: "nav-title" }, m.title), h("span", { class: "nav-unit" }, m.unit), done()))));
  const oldD = disclosure("Old module pages", h("span", { class: "tree-sub" }, h("span", { class: "tree-meta" }, "until each unit is rebuilt")), h("div", { class: "tree-panel" }, oldList));
  host.append(list, h("a", { class: "nav-overview nav-mock", href: "#/mock-exam", "data-id": "mock-exam" }, "Mock exam"));
  if (old.length) host.append(h("ol", { class: "tree" }, oldD.el)); // append(null) would write the text "null"

  function paint() {
    host.querySelectorAll("a[data-id]").forEach((a) => a.toggleAttribute("data-done", progress.isDone(a.dataset.id)));
    for (const u of units) {
      const ui = unitUI.get(u.id);
      const subj = subjectsOf(u.id);
      const n = progress.count(subj.map((p) => p.id));
      ui.meta.textContent = u.built ? `${n} of ${subj.length} subjects studied` : "Old pages, not rebuilt yet";
      ui.bar.hidden = !u.built;
      ui.bar.firstChild.style.setProperty("--p", String(subj.length ? n / subj.length : 0));
    }
    host.querySelectorAll("[data-check]").forEach((el) => {
      const r = progress.getCheck(el.dataset.check);
      el.replaceChildren(...(r ? [h("span", { class: "sr-only" }, "Last result: "), `${r.right} of ${r.total}`] : []));
    });
  }
  const off = progress.onChange(paint);
  paint();

  // Bring the current link into view inside the sidebar scroller only (never the page). Instant jump, so no motion to gate; skipped while the sidebar is hidden.
  function revealCurrent() {
    const a = host.querySelector('a[aria-current="page"]');
    const box = host.closest(".sidebar");
    if (!a || !box || !box.clientHeight) return;
    const head = box.querySelector(".sidebar-head");
    const top = Math.max(box.getBoundingClientRect().top, head ? head.getBoundingClientRect().bottom : 0);
    const r = a.getBoundingClientRect();
    const pad = 8;
    const over = r.bottom + pad - box.getBoundingClientRect().bottom;
    const under = top + pad - r.top;
    if (over > 0) box.scrollTop += over;
    else if (under > 0) box.scrollTop -= under;
  }

  return {
    paint,
    /** Mark id current (any page id, module id, "mock-exam" or ""); open its unit and topic. */
    setCurrent(id) {
      host.querySelectorAll("a[data-id]").forEach((a) => (a.dataset.id === id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
      const p = pageById[id];
      if (p) {
        unitUI.get(p.unitId).d.open(true);
        topicUI.get(p.topicId)?.open(true); // Exam focus Overview has no topic disclosure
      } else if (old.some((m) => m.id === id)) oldD.open(true);
      revealCurrent();
    },
    destroy: off,
  };
}
