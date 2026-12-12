// Three figures: coverage (bars vs syllabus weights), pacing (90-minute track), results (marks per question).
// HTML tables and bars, not SVG text: real text reflows at 320px and every bar carries its number.
import { clock, coverageRows, pacing, EXAM } from "../../core/mockexam.js";
import { fmt } from "../../ui/format.js";
import { h } from "../../ui/dom.js";
import { scrollRegion } from "../../ui/forms.js";

const SLOTS = EXAM.minutes / EXAM.minutesEach;
const pct = (x) => `${fmt(x * 100, 1)}%`;
const bar = (v, cls = "") => h("span", { class: `mx-bar ${cls}`.trim(), "aria-hidden": "true", style: `--v:${Math.max(0, Math.min(1, v))}` });

/** Coverage table: outline bar = syllabus weight, solid bar = this paper's share. update(paper, weights, titles). */
export function createCoverage(body) {
  const tbody = h("tbody");
  body.append(
    scrollRegion(
      "Coverage table",
      h(
        "table",
        { class: "mx-table mx-cov" },
        h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Module"), h("th", { scope: "col" }, "Syllabus weight (outline)"), h("th", { scope: "col" }, "On this paper (solid)"))),
        tbody,
      ),
    ),
  );
  return {
    update(paper, weights, titles) {
      const rows = coverageRows(paper, weights);
      const top = Math.max(0.3, ...rows.map((r) => Math.max(r.weight, r.share)));
      const n = paper.questions.length;
      tbody.replaceChildren(
        ...rows.map((r) =>
          h(
            "tr",
            {},
            h("th", { scope: "row" }, titles[r.moduleId] ?? r.moduleId),
            h("td", {}, bar(r.weight / top, "mx-bar-weight"), h("span", { class: "mx-num", "data-output": "" }, pct(r.weight))),
            h("td", {}, bar(r.share / top, "mx-bar-paper"), h("span", { class: "mx-num", "data-output": "" }, `${r.count} of ${n} (${pct(r.share)})`)),
          ),
        ),
      );
    },
  };
}

/** Pacing track: equal slots, fill = time used. update(elapsedMs, answered, started). */
export function createPacing(body) {
  const fill = h("span", { class: "mx-fill", "aria-hidden": "true" });
  const ticks = Array.from({ length: SLOTS }, (_, i) =>
    h("li", { class: "mx-slot" }, h("span", { class: "mx-slot-l" }, `Slot ${i + 1}`), h("span", { class: "mx-slot-t" }, `${i * EXAM.minutesEach}–${(i + 1) * EXAM.minutesEach}`)),
  );
  const dl = h("dl", { class: "st-values mx-pace-vals" });
  const val = (name) => {
    const dd = h("dd", { "data-output": "" });
    dl.append(h("div", { class: "kv" }, h("dt", {}, name), dd));
    return dd;
  };
  const [used, left, slot, status] = [val("Time used"), val("Time left"), val("Question slot"), val("Pace")];
  body.append(h("div", { class: "mx-track" }, fill, h("ol", { class: "mx-slots", "aria-label": `${SLOTS} question slots of ${EXAM.minutesEach} minutes each; times shown are minutes from the start` }, ...ticks)), dl);
  return {
    update(elapsedMs, answered, started) {
      const p = pacing(elapsedMs, answered);
      fill.style.setProperty("--p", String(p.fraction));
      used.textContent = clock(p.elapsedMs);
      left.textContent = clock(p.remainingMs);
      slot.textContent = started ? `${p.slot} of ${SLOTS} (${p.slotStartMin}–${p.slotEndMin} min), ${clock(p.slotLeftMs)} left in slot` : "not started";
      status.textContent = started ? `${p.status} (${answered} answered, ${p.expectedDone} expected)` : "not started";
    },
  };
}

/** Results breakdown. update(rows|null, titles); rows are scorePaper().perQuestion. null shows the empty state. */
export function createResults(body) {
  const empty = h("p", { class: "mx-empty" }, "No marks yet. Finish the exam and mark your answers: one bar per question appears here.");
  const tbody = h("tbody");
  const table = scrollRegion(
    "Marks per question",
    h(
      "table",
      { class: "mx-table mx-res" },
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Question"), h("th", { scope: "col" }, "Topic"), h("th", { scope: "col" }, "Marks (solid earned, hatched lost)"), h("th", { scope: "col" }, "Counted?"))),
      tbody,
    ),
  );
  table.hidden = true;
  body.append(empty, table);
  const STATUS = { counted: "counted", "not-counted": `not counted (best ${EXAM.attempt} count)`, skipped: "skipped" };
  return {
    update(rows, titles) {
      empty.hidden = Boolean(rows);
      table.hidden = !rows;
      if (!rows) return tbody.replaceChildren();
      tbody.replaceChildren(
        ...rows.map((r) =>
          h(
            "tr",
            { class: `mx-res-${r.status}` },
            h("th", { scope: "row" }, `Q${r.n}`),
            h("td", {}, titles[r.moduleId] ?? r.moduleId),
            h("td", {}, h("span", { class: "mx-bar mx-bar-lost", "aria-hidden": "true" }, bar(r.earned / r.max, "mx-bar-earned")), h("span", { class: "mx-num", "data-output": "" }, `${fmt(r.earned, 1)} / ${r.max}`)),
            h("td", {}, STATUS[r.status]),
          ),
        ),
      );
    },
  };
}
