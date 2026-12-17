import { useEffect, useId, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { pageById, subjectsOf, topicById, unitById, units } from "../../../js/curriculum.js";
import { isImportantSubject, isImportantTopic, isInImportantView } from "../../../js/importance.js";
import { isFocusId } from "../pages/focus/ids.js";
import { SUBJECT_IDS, useStudiedMap } from "../state/progress.js";
import { familyStyle } from "../styles/families.js";
import { ImportantDot, ImportantTag } from "./ImportantTag.jsx";
import { ImportantToggle } from "./ThemeToggle.jsx";
import { useImportantOnly } from "./useImportantMode.js";

// Hierarchy figure: unit > topic > subject. Group headers are real buttons (aria-expanded);
// leaves are router links, current one gets aria-current="page".
// Keyboard (DESIGN 7.3): the tree is ONE tab stop (roving tabindex). Up/Down walk the visible items,
// Right opens a group or steps into it, Left closes it or steps to the parent, Home/End jump to the ends.
// overlay = narrow screen drawer (modal: focus trapped, Escape closes).

// onNavigate: close drawer in the same batch as the route change, so main is not inert when h1 takes focus.
function NavLink({ to, current, important, onNavigate, nav, children }) {
  return (
    <Link to={`/${to}`} className="nav-link" aria-current={current ? "page" : undefined} data-important={important || undefined} onClick={onNavigate} {...nav}>
      {children}
    </Link>
  );
}

// Static tree model: the same walk gives the rendered rows and the visible keys (for the roving stop).
const link = (key, parent, to, extra = {}) => ({ key, parent, kind: "link", to, ...extra });
const TREE = [...units.map((u) => ({
  key: `g:${u.id}`,
  parent: "",
  kind: "unit",
  unit: u,
  children: [
    link(`l:${u.id}`, `g:${u.id}`, u.id, { text: "Unit overview" }),
    ...u.topicIds.map((tid) => {
      const topic = topicById[tid];
      return {
        key: `g:${tid}`,
        parent: `g:${u.id}`,
        kind: "topic",
        topic,
        children: [
          ...subjectsOf(u.id)
            .filter((s) => s.topicId === tid)
            .map((s) => link(`l:${s.id}`, `g:${tid}`, s.id, { subject: s })),
          link(`l:${topic.checkId}`, `g:${tid}`, topic.checkId, { text: "Check this topic" }),
        ],
      };
    }),
  ],
})),
// Closing entry: the Exam focus section is not a unit, so it is one plain link (its pages are listed on that page).
link("l:focus", "", "focus", { text: "Exam focus" }),
];

// Important-only view. Current page's unit/topic/subject always stay, so the student is never stranded.
// Topic = important, or holds the current page. Unit = has a kept topic, or holds the current page.
function importantTree(id) {
  const [curUnit, curTopic] = ancestors(id);
  const out = [];
  for (const n of TREE) {
    if (n.kind !== "unit") {
      out.push(n); // Exam focus link
      continue;
    }
    const kept = n.children.filter((c) => {
      if (c.kind !== "topic") return true; // "Unit overview" link
      return isInImportantView(c.topic.checkId) || c.topic.id === curTopic;
    });
    if (!kept.some((c) => c.kind === "topic") && n.unit.id !== curUnit) continue;
    out.push({
      ...n,
      children: kept.map((c) =>
        c.kind !== "topic"
          ? c
          : { ...c, children: c.children.filter((l) => !l.subject || isInImportantView(l.subject.id) || l.subject.id === id) },
      ),
    });
  }
  return out;
}

function visibleKeys(expanded, nodes, out = []) {
  for (const n of nodes) {
    out.push(n.key);
    if (n.children && expanded.has(n.key.slice(2))) visibleKeys(expanded, n.children, out);
  }
  return out;
}

function ancestors(id) {
  const unitId = pageById[id]?.unitId ?? topicById[id]?.unitId ?? (unitById[id] ? id : null);
  const topicId = pageById[id]?.topicId ?? (topicById[id] ? id : null);
  return [unitId, topicId].filter(Boolean);
}

// Units for the slim rail: same rows as the tree, so Important only hides the same units. current = unit holding the page.
export function railUnits(id, important) {
  const rows = (important ? importantTree(id) : TREE).filter((n) => n.kind === "unit").map((n) => n.unit);
  return { rows, current: ancestors(id)[0] ?? null };
}

export function Sidebar({ overlay, open, onClose }) {
  const { pageId: id = "" } = useParams();
  const { on: important, set: setMode } = useImportantOnly();
  const boxRef = useRef(null);
  const asideRef = useRef(null);
  const settingsLabelId = useId();
  const [expanded, setExpanded] = useState(() => new Set(ancestors(id)));
  const [stop, setStop] = useState(null); // roving tab stop: key of the one tabbable item (null = current page, else first)
  const [seenId, setSeenId] = useState(id);
  const studied = useStudiedMap();
  const studiedCount = Object.keys(studied).length;

  // Route changed: open the current item's groups (derive during render, so the DOM has it before effects).
  if (seenId !== id) {
    setSeenId(id);
    setExpanded((prev) => new Set([...prev, ...ancestors(id)]));
    setStop(null);
  }

  const toggle = (key) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const setOpen = (key, on) =>
    setExpanded((prev) => {
      if (prev.has(key) === on) return prev;
      const next = new Set(prev);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });

  // The one tabbable item: where focus last was, else the current page, else the first item.
  const tree = important ? importantTree(id) : TREE;
  const visible = visibleKeys(expanded, tree);
  const currentKey = isFocusId(id) ? "l:focus" : `l:${id}`; // every focus page sits under the one Exam focus link
  const tabKey = visible.includes(stop) ? stop : visible.includes(currentKey) ? currentKey : visible[0];
  const navProps = (key, parent) => ({ "data-nav-key": key, "data-nav-parent": parent, tabIndex: key === tabKey ? 0 : -1 });

  // Hierarchy keys. Items are read from the DOM, so only visible rows take part.
  const onTreeKeyDown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const el = e.target.closest?.("[data-nav-key]");
    if (!el || !boxRef.current?.contains(el)) return;
    const items = [...boxRef.current.querySelectorAll("[data-nav-key]")];
    const at = items.indexOf(el);
    const key = el.dataset.navKey;
    const group = el.getAttribute("aria-expanded") !== null;
    const go = (target) => {
      e.preventDefault();
      target?.focus();
    };
    switch (e.key) {
      case "ArrowDown":
        return go(items[at + 1]);
      case "ArrowUp":
        return go(items[at - 1]);
      case "Home":
        return go(items[0]);
      case "End":
        return go(items.at(-1));
      case "ArrowRight":
        if (!group) return go(null);
        if (el.getAttribute("aria-expanded") === "false") {
          e.preventDefault();
          return setOpen(key.slice(2), true);
        }
        return go(items[at + 1]?.dataset.navParent === key ? items[at + 1] : null);
      case "ArrowLeft":
        if (group && el.getAttribute("aria-expanded") === "true") {
          e.preventDefault();
          return setOpen(key.slice(2), false);
        }
        return go(items.find((n) => n.dataset.navKey === el.dataset.navParent));
      case " ":
        if (!group) {
          // A link does not act on Space by itself.
          e.preventDefault();
          el.click();
        }
        return undefined;
      default:
        return undefined;
    }
  };
  const onTreeFocus = (e) => {
    const key = e.target.closest?.("[data-nav-key]")?.dataset.navKey;
    if (key) setStop(key);
  };

  // Scroll tree box only; scrollIntoView would move page. Footer is a sibling, never covers a row.
  // Pad = CSS scroll-padding keeps ring gap. jsdom has none: NaN, so 0.
  useEffect(() => {
    const box = boxRef.current;
    const el = box?.querySelector('[aria-current="page"]');
    if (!box || !el) return;
    const css = getComputedStyle(box);
    const padTop = parseFloat(css.scrollPaddingTop) || 0;
    const padBottom = parseFloat(css.scrollPaddingBottom) || 0;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top - padTop < box.scrollTop) box.scrollTop = top - padTop;
    else if (bottom + padBottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom + padBottom - box.clientHeight;
  }, [id, open, important]); // open: display:none zeroes offsets, redo on reveal. important: tree reshapes

  // Drawer open: focus moves in.
  useEffect(() => {
    if (overlay && open) asideRef.current?.querySelector("button")?.focus();
  }, [overlay, open]);

  const modal = overlay && open;

  // Modal drawer: key handling lives on document so Escape/Tab work even if focus fell to <body>.
  // Also locks body scroll; restored on close/unmount.
  useEffect(() => {
    if (!modal) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose(true);
      } else if (e.key === "Tab") {
        // Tab stops only: the tree is one stop (roving), so its other rows are skipped.
        const items = [...asideRef.current.querySelectorAll("a[href], button")].filter((el) => el.tabIndex >= 0 && !el.disabled);
        const first = items[0];
        const last = items[items.length - 1];
        const inside = asideRef.current.contains(document.activeElement);
        if (!inside || (e.shiftKey && document.activeElement === first)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [modal, onClose]);

  const closeOnNav = () => onClose(false);

  function renderNode(n) {
    const nav = navProps(n.key, n.parent);
    if (n.kind === "link" && n.subject) {
      const s = n.subject;
      const done = studied[s.id] === true;
      const imp = isImportantSubject(s.id);
      return (
        <li key={n.key}>
          <NavLink onNavigate={closeOnNav} to={s.id} current={id === s.id} important={imp} nav={nav}>
            {imp ? <ImportantDot /> : null}
            <span className="nav-no">{s.no}</span>{" "}
            <span className="nav-text">
              {s.title}
              {imp ? <ImportantTag inName /> : null}
            </span>
            {done ? (
              <>
                <span className="nav-done" aria-hidden="true">
                  {"\u2713"}
                </span>
                <span className="sr-only">, studied</span>
              </>
            ) : null}
          </NavLink>
        </li>
      );
    }
    if (n.kind === "link") {
      return (
        <li key={n.key}>
          <NavLink onNavigate={closeOnNav} to={n.to} current={id === n.to || (n.to === "focus" && isFocusId(id))} nav={nav}>
            {n.text}
          </NavLink>
        </li>
      );
    }
    const gid = n.key.slice(2);
    const isOpen = expanded.has(gid);
    const imp = n.kind === "topic" && isImportantTopic(gid);
    const label =
      n.kind === "unit" ? (
        <>
          <span className="fam-dot" aria-hidden="true" />
          <span className="nav-no">{n.unit.no}</span> {n.unit.title}
        </>
      ) : (
        <>
          {imp ? <ImportantDot /> : null}
          <span className="nav-no">{n.topic.no}</span>{" "}
          <span className="nav-text">
            {n.topic.title}
            {imp ? <ImportantTag inName /> : null}
          </span>
        </>
      );
    return (
      <li key={n.key}>
        <button
          type="button"
          className={n.kind === "topic" ? "nav-group nav-topic" : "nav-group"}
          style={n.kind === "unit" ? familyStyle(gid) : undefined}
          data-important={imp || undefined}
          aria-expanded={isOpen}
          onClick={() => toggle(gid)}
          {...nav}
        >
          {label}
        </button>
        {isOpen && <ul>{n.children.map(renderNode)}</ul>}
      </li>
    );
  }

  return (
    <aside
      ref={asideRef}
      className="sidebar"
      data-open={open}
      role={modal ? "dialog" : undefined}
      aria-modal={modal ? "true" : undefined}
      aria-label={modal ? "Contents" : undefined}
      tabIndex={-1}
    >
      {overlay && (
        <button type="button" className="ctl nav-close" onClick={() => onClose(true)}>
          Close contents
        </button>
      )}
      <p className="nav-progress" aria-live="polite" aria-atomic="true">
        {studiedCount} of {SUBJECT_IDS.length} subjects studied
      </p>
      <nav aria-label="Contents" ref={boxRef} className="nav-tree" onKeyDown={onTreeKeyDown} onFocus={onTreeFocus}>
        <ul>{tree.map(renderNode)}</ul>
      </nav>
      {/* Settings footer, DOM-last: tab order is Close, tree (one stop), switch. group + visible name, no landmark noise. */}
      <div className="nav-settings" role="group" aria-labelledby={settingsLabelId}>
        <p className="nav-settings-label" id={settingsLabelId}>
          Settings
        </p>
        <ImportantToggle on={important} onChange={setMode} />
        {important && <p className="nav-settings-note">Showing important topics only.</p>}
      </div>
    </aside>
  );
}
