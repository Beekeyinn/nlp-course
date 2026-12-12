// Sticky "On this page" bar + deep-link jumps. Built by js/app.js after mount().
// Reads [data-section], [data-nav-label], [data-visual] > h3, details.collapsible > summary. Sets ids <module>-<section>[-n].
import { h, s, uid } from "./dom.js";

const PARTS = "[data-visual] > h3, details.collapsible > summary";
const SUMMARY_WORDS = 8; // level-2 label cap: long summaries are cut at a word boundary

/** Free id for el: wanted, else wanted-2, wanted-3... An id the author set is kept. */
function ensureId(el, wanted) {
  if (el.id) return el.id;
  let id = wanted;
  for (let n = 2; document.getElementById(id); n++) id = `${wanted}-${n}`;
  el.id = id;
  return id;
}

const shorten = (text) => {
  const w = text.replace(/\s+/g, " ").trim().split(" ");
  return w.length > SUMMARY_WORDS ? `${w.slice(0, SUMMARY_WORDS).join(" ")}…` : w.join(" ");
};

/** Anchor target inside the module root for `#/<id>/<anchor>`. anchor: short ("exam", "lab-2") or full ("attention-exam"). */
export function resolveAnchor(root, moduleId, anchor) {
  if (!anchor || !/^[\w-]+$/.test(anchor)) return null;
  return root.querySelector(`#${CSS.escape(`${moduleId}-${anchor}`)}`) ?? root.querySelector(`#${CSS.escape(anchor)}`);
}

/** Open closed <details> around el, scroll it under the sticky bars (scroll-padding-top), move focus to its heading. Returns false if not found. */
export function jumpTo(root, moduleId, anchor) {
  const el = resolveAnchor(root, moduleId, anchor);
  if (!el) return false;
  for (let d = el.closest("details"); d; d = d.parentElement?.closest("details")) d.open = true;
  el.scrollIntoView({ block: "start", behavior: "auto" });
  const f = el.matches("details") ? el.querySelector(":scope > summary") : el.matches("section") ? el.querySelector(":scope > h2") : el.matches("figure") ? el.querySelector(":scope > h3") : el;
  if (f) {
    if (!f.matches("a, button, input, select, textarea, summary, [tabindex]")) f.tabIndex = -1;
    f.focus({ preventScroll: true });
  }
  return true;
}

/** buildPageNav({ moduleId, root, host, before }) -> { el, refresh(), reveal(), destroy() } | null (<2 sections). */
// Inserts <nav class="pagenav"> in host before `before`. Publishes its height as --pagenav-h on <html>.
export function buildPageNav({ moduleId, root, host, before = null }) {
  const doc = document.documentElement;
  const panelId = uid("pn");
  const links = new Map(); // key -> section <a>
  let data = []; // [{ key, label, el, parts: [{ id, label, target, heading }] }]
  let sig = "";
  let current = null;
  let want = null; // sub list wanted while focus sits inside the panel

  const short = (id) => (id.startsWith(`${moduleId}-`) ? id.slice(moduleId.length + 1) : id);
  const href = (id) => `#/${moduleId}/${short(id)}`;

  // ---- scan the module ----
  function scan() {
    return [...root.querySelectorAll("[data-section]")].map((el) => {
      const key = el.dataset.section;
      const label = el.dataset.navLabel || el.querySelector("h2")?.textContent.trim() || key;
      const id = ensureId(el, `${moduleId}-${key}`);
      const parts = [...el.querySelectorAll(PARTS)]
        .map((heading, n) => {
          const target = heading.parentElement;
          return { id: ensureId(target, `${moduleId}-${key}-${n + 1}`), label: shorten(heading.textContent), target };
        })
        .filter((p) => p.label);
      return { key, label, el, id, parts };
    });
  }
  const signature = (list) => list.map((d) => `${d.key}|${d.label}|${d.parts.map((p) => p.label).join("~")}`).join("\n");

  data = scan();
  if (data.length < 2) return null; // nothing to navigate
  sig = signature(data);
  current = data[0].key;

  // ---- markup ----
  const chev = s("svg", { viewBox: "0 0 16 16", width: "16", height: "16", "aria-hidden": "true", class: "ico pn-chev" }, s("path", { d: "M4 6l4 4 4-4", fill: "none", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round" }));
  const curLabel = h("span", { class: "pn-cur" });
  const toggle = h("button", { type: "button", class: "btn pn-toggle", "aria-expanded": "false", "aria-controls": panelId }, h("span", { class: "sr-only" }, "On this page: "), curLabel, chev);
  const quick = h("span", { class: "pn-quick" });
  const subs = h("div", { class: "pn-subs" });
  const list = h("ol", { class: "pn-list" });
  const panel = h("div", { class: "pn-panel", id: panelId }, subs, h("p", { class: "pn-all-h" }, "All sections"), list);
  const nav = h("nav", { class: "pagenav", "aria-label": "On this page", "data-pagenav": "" }, h("div", { class: "pn-bar" }, toggle, quick), panel);

  function render() {
    links.clear();
    list.replaceChildren(
      ...data.map((d) => {
        const a = h("a", { href: href(d.id), "data-key": d.key }, d.label);
        links.set(d.key, a);
        return h("li", {}, a);
      }),
    );
    quick.replaceChildren(
      ...["exam", "trainer"]
        .map((k) => data.find((d) => d.key === k))
        .filter(Boolean)
        .map((d) => h("a", { class: "btn pn-quick-link", href: href(d.id), "data-key": d.key }, d.key === "exam" ? "Exam" : "Trainer")),
    );
    subs.replaceChildren(
      ...data
        .filter((d) => d.parts.length)
        .map((d) =>
          h(
            "div",
            { class: "pn-sub", "data-for": d.key, hidden: true },
            h("p", { class: "pn-sub-h" }, `In ${d.label}`),
            h("ol", { "aria-label": `Parts of ${d.label}` }, ...d.parts.map((p) => h("li", {}, h("a", { href: href(p.id), "data-key": d.key }, p.label)))),
          ),
        ),
    );
    paintCurrent(true);
  }

  function paintCurrent(force = false) {
    const key = current ?? data[0]?.key;
    links.forEach((a, k) => (k === key ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
    quick.querySelectorAll("a").forEach((a) => (a.dataset.key === key ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
    curLabel.textContent = data.find((d) => d.key === key)?.label ?? "";
    // never swap the sub list under a focused link
    if (!force && subs.contains(document.activeElement)) return void (want = key);
    subs.querySelectorAll(".pn-sub").forEach((el) => (el.hidden = el.dataset.for !== key));
  }

  const setCurrent = (key) => {
    if (key === current) return;
    current = key;
    paintCurrent();
  };

  // ---- dropdown (narrow) ----
  const narrow = () => toggle.offsetParent !== null; // toggle is display:none when the bar is wide
  const isOpen = () => nav.hasAttribute("data-open");
  function open() {
    nav.setAttribute("data-open", "");
    toggle.setAttribute("aria-expanded", "true");
  }
  function close(refocus = false) {
    if (!isOpen()) return;
    nav.removeAttribute("data-open");
    toggle.setAttribute("aria-expanded", "false");
    if (refocus) toggle.focus();
  }
  toggle.addEventListener("click", () => (isOpen() ? close() : open()));
  nav.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) {
      e.stopPropagation();
      close(true);
    }
  });
  nav.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-key]");
    if (!a) return;
    setCurrent(a.dataset.key);
    close();
  });
  nav.addEventListener("focusout", (e) => {
    if (!nav.contains(e.relatedTarget)) {
      close();
      if (want) {
        want = null;
        paintCurrent(true); // apply the sub list that was held back while focus was inside
      }
    }
  });
  const onOutside = (e) => !nav.contains(e.target) && close();
  document.addEventListener("pointerdown", onOutside);

  // ---- current section ----
  const seen = new Set();
  let io = null;
  function observe() {
    io?.disconnect();
    seen.clear();
    // band 18%-38% from the top of the viewport: the section crossing it is "current"; last one wins when two cross
    io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
        const hit = [...data].reverse().find((d) => seen.has(d.el));
        if (hit) setCurrent(hit.key);
      },
      { rootMargin: "-18% 0px -62% 0px", threshold: 0 },
    );
    data.forEach((d) => io.observe(d.el));
  }
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      // short last section may never cross the band: pin it at the page end
      if (innerHeight + scrollY >= doc.scrollHeight - 4 && data.length) setCurrent(data[data.length - 1].key);
    });
  };
  addEventListener("scroll", onScroll, { passive: true });

  // ---- sticky height for scroll-padding-top ----
  const publish = () => doc.style.setProperty("--pagenav-h", `${nav.offsetHeight}px`);
  const ro = new ResizeObserver(publish);

  // ---- rescan when the module adds or drops sections or headings ----
  function refresh() {
    const next = scan();
    const nextSig = signature(next);
    if (nextSig === sig) return;
    if (nav.contains(document.activeElement)) return; // retried by the mutation observer later
    sig = nextSig;
    data = next;
    if (!data.some((d) => d.key === current)) current = data[0]?.key ?? null;
    render();
    observe();
    publish();
  }
  let pending = 0;
  const mo = new MutationObserver(() => {
    if (pending) return;
    pending = requestAnimationFrame(() => {
      pending = 0;
      refresh();
    });
  });

  render();
  host.insertBefore(nav, before);
  observe();
  publish();
  ro.observe(nav);
  mo.observe(root, { childList: true, subtree: true });

  return {
    el: nav,
    refresh,
    /** Footer "Sections": open the list (narrow) and focus the current section link. */
    reveal() {
      if (narrow()) open();
      (links.get(current ?? data[0].key) ?? toggle).focus();
    },
    destroy() {
      io?.disconnect();
      ro.disconnect();
      mo.disconnect();
      cancelAnimationFrame(pending);
      removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerdown", onOutside);
      doc.style.removeProperty("--pagenav-h");
      nav.remove();
    },
  };
}
