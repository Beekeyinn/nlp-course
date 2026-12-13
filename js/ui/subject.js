// Subject page scaffold (DESIGN.md s7): parts in fixed order, each a heading + sticky pane + a column of beats. Exposed as ctx.subject(root, spec).
// Markers for tests: [data-section=<part>], [data-beat], [data-idea], .pitfall (item callout), ul.beat-points; pane [role=group] in .pane; active beat [data-active] + aria-current="step".
import { PART_ORDER } from "../curriculum.js";
import { h } from "./dom.js";
import { mathText, mathify, watchMath } from "./mathtext.js";
import { createPane } from "./pane.js";
import { watchBeats } from "./scrolly.js";

export const PART_TITLES = { theory: "Theory", dataflow: "Data flow", step: "Step", exam: "Exam", trainer: "Trainer" };

/** Bullet list of plain strings (no HTML parsing); $tex$ segments render as KaTeX via mathText. */
export const bulletList = (points) => h("ul", { class: "beat-points" }, ...points.map((t) => h("li", {}, mathText(t))));

/** Callouts [{ lead, text, tag? }]: one div each; the visible tag word (item tag, else param) is the label, so colour is never the only cue. No role/aria-label: a landmark per callout would be noise. */
export const pitfallBox = (items, tag = "Pitfall") =>
  h("div", { class: "pitfalls" }, ...items.map((p) => h("div", { class: "pitfall" }, h("p", { class: "pitfall-lead" }, h("span", { class: "pitfall-tag" }, p.tag ?? tag), " ", mathText(p.lead)), h("p", { class: "pitfall-text" }, mathText(p.text)))));

// buildSubject(ctx, root, spec) -> { el, parts: { [id]: { el, text, pane } } }. spec { idea?, parts: [{ id, title?, figure?, beats?, render? }] }.
// beat { label, html, points?: string[] (bullets), render(el, ctx), pitfalls?: [{ lead, text }], step?, caption? }; a beat with no content draws no .beat-text; part order is sorted to the fixed order. Full contract: DESIGN.md s7.
export function buildSubject(ctx, root, spec) {
  const wrap = h("div", { class: "subject" });
  if (spec.idea) {
    const idea = h("p", { class: "subj-idea", "data-prose": "", "data-idea": "", html: spec.idea });
    wrap.append(idea);
    mathify(idea); // static: $tex$ in the idea line
  }
  const out = {};
  const parts = [...spec.parts].sort((a, b) => PART_ORDER.indexOf(a.id) - PART_ORDER.indexOf(b.id));
  for (const p of parts) {
    if (!PART_TITLES[p.id]) throw new Error(`subject: unknown part "${p.id}" (use ${PART_ORDER.join(", ")})`);
    out[p.id] = buildPart(ctx, p);
    wrap.append(out[p.id].el);
  }
  root.append(wrap);
  return { el: wrap, parts: out };
}

function buildPart(ctx, p) {
  const title = p.title ?? PART_TITLES[p.id];
  const id = `${ctx.moduleId}-${p.id}`;
  const beats = p.beats ?? [];
  const driven = beats.some((b) => b.step != null);
  // stacked layout shows one beat body at a time; a beat with no step could never become current, so its text would be unreachable
  const loose = driven ? beats.filter((b) => b.step == null).map((b) => `"${b.label}"`) : [];
  if (loose.length) throw new Error(`subject: part "${p.id}" drives a figure, so every beat needs a step; missing on ${loose.join(", ")}`);
  const section = h("section", { class: "subj-part", id, "data-section": p.id, "data-nav-label": PART_TITLES[p.id], "aria-labelledby": `${id}-h`, "data-driven": driven ? "" : null }, h("h2", { id: `${id}-h` }, title));
  const grid = h("div", { class: "part-grid", "data-figure": p.figure ? "" : null });
  const list = h("ol", { class: "beats", "aria-label": `${title}: beats` });
  const text = h("div", { class: "part-text", tabindex: "-1" }, list);
  let pane = null;

  const els = beats.map((b, i) => {
    const label = h("h3", { class: "beat-label", tabindex: "-1" }); // focus target for "Skip to text" when a beat has no button
    if (b.step != null) label.append(h("button", { type: "button", class: "beat-btn", onclick: () => pane?.go(i) }, b.label, h("span", { class: "sr-only" }, ". Show in figure")));
    else label.append(b.label);
    const body = h("div", { class: "beat-text", html: b.html });
    if (b.points?.length) body.append(bulletList(b.points));
    b.render?.(body, ctx);
    if (b.pitfalls?.length) body.append(pitfallBox(b.pitfalls));
    b.after?.forEach((fn) => fn(body, ctx));
    // empty body: not attached (pane.js still holds the node; hidden/lead on it are harmless), so no gap sits beside the figure
    const bare = !body.hasChildNodes();
    const li = h("li", { class: "beat", "data-beat": String(i), "data-drives": b.step != null ? "" : null, "data-bare": bare ? "" : null }, label, bare ? null : body);
    list.append(li);
    return { li, label, body };
  });
  p.render?.(text, ctx);

  let watcher = null;
  if (p.figure) {
    pane = createPane(ctx, { title, factory: p.figure, beats, beatEls: els, textEl: text, scrollBeat: () => watcher?.current() ?? -1 });
    grid.append(pane.el);
    if (driven) {
      watcher = watchBeats({
        part: section,
        items: beats.flatMap((b, i) => (b.step != null ? [{ index: i, el: els[i].li }] : [])),
        isWide: pane.wide,
        onBeat: (i) => pane.follow && pane.show(i, "scroll"),
      });
    }
    ctx.track(() => {
      watcher?.destroy();
      pane.destroy();
    });
  }
  grid.append(text);
  section.append(grid);
  watchMath(section);
  return { el: section, text, pane };
}
