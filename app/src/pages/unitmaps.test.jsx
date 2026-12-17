// Concept maps of units 1 to 9: data rules, drawing rules and the unit page that renders each map.
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { pageById, subjectsOf, topicById, unitById } from "../../../js/curriculum.js";
import { unitMaterials } from "../../../js/unitMaterials.js";
import { SLIDE_REF } from "../../../tests/lib/patterns.js";
import { UnitOverview } from "./UnitOverview.jsx";
import { unitMaps } from "./unitMaps.js";

const UNITS = ["u1", "u2", "u3", "u4", "u5", "u6", "u7", "u8", "u9"];
const BOX_W = 184; // Network.jsx box size
const BOX_H = 76;

// Edge endpoints as Network.jsx draws them (padding cancels out).
function segment(e, byId) {
  const s = byId.get(e.source);
  const t = byId.get(e.target);
  if (t.position.x < s.position.x + BOX_W) {
    const down = t.position.y >= s.position.y;
    return [
      [s.position.x + BOX_W / 2, down ? s.position.y + BOX_H : s.position.y],
      [t.position.x + BOX_W / 2, down ? t.position.y : t.position.y + BOX_H],
    ];
  }
  return [
    [s.position.x + BOX_W, s.position.y + BOX_H / 2],
    [t.position.x, t.position.y + BOX_H / 2],
  ];
}

describe.each(UNITS)("map data of %s", (uid) => {
  const { nodes, edges } = unitMaps[uid];
  const subjects = subjectsOf(uid);

  it("has one node per subject of the unit, exactly once, labelled with the curriculum title and number", () => {
    const ids = nodes.map((n) => n.id);
    expect(ids).toHaveLength(subjects.length);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(subjects.map((s) => s.id).sort());
    for (const n of nodes) {
      expect(n.label.trim()).not.toBe("");
      expect(n.label).toBe(pageById[n.id].title);
      expect(n.sub).toBe(pageById[n.id].no);
      expect(SLIDE_REF.test(n.label)).toBe(false);
    }
  });

  it("links every node to its subject route", () => {
    for (const n of nodes) expect(n.href).toBe(`#/${n.id}`);
  });

  it("has edges between known nodes, with no self-loop and no duplicate", () => {
    const ids = new Set(nodes.map((n) => n.id));
    const seen = new Set();
    expect(edges.length).toBeGreaterThan(0);
    for (const e of edges) {
      expect(ids.has(e.source)).toBe(true);
      expect(ids.has(e.target)).toBe(true);
      expect(e.source).not.toBe(e.target);
      const key = `${e.source}>${e.target}`;
      expect(e.id).toBe(key);
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  it("is a readable size: at most 2 edges per node on average, every node connected", () => {
    expect(edges.length / nodes.length).toBeLessThanOrEqual(2);
    const touched = new Set(edges.flatMap((e) => [e.source, e.target]));
    for (const n of nodes) expect(touched.has(n.id), n.id).toBe(true);
  });

  it("has no cycle, so every arrow can run forward", () => {
    const indeg = new Map(nodes.map((n) => [n.id, 0]));
    for (const e of edges) indeg.set(e.target, indeg.get(e.target) + 1);
    const queue = nodes.filter((n) => indeg.get(n.id) === 0).map((n) => n.id);
    let done = 0;
    while (queue.length) {
      const id = queue.shift();
      done += 1;
      for (const e of edges.filter((x) => x.source === id)) {
        indeg.set(e.target, indeg.get(e.target) - 1);
        if (indeg.get(e.target) === 0) queue.push(e.target);
      }
    }
    expect(done).toBe(nodes.length);
  });

  it("keeps every position at 0 or more, with no two boxes at the same spot", () => {
    const spots = new Set();
    for (const n of nodes) {
      expect(n.position.x).toBeGreaterThanOrEqual(0);
      expect(n.position.y).toBeGreaterThanOrEqual(0);
      const key = `${n.position.x},${n.position.y}`;
      expect(spots.has(key)).toBe(false);
      spots.add(key);
    }
  });

  it("lists nodes by x, then y (array order is Tab order)", () => {
    const sorted = [...nodes].sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y);
    expect(nodes.map((n) => n.id)).toEqual(sorted.map((n) => n.id));
  });

  it("runs every arrow rightwards, or downwards inside one column", () => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    for (const e of edges) {
      const s = byId.get(e.source).position;
      const t = byId.get(e.target).position;
      expect(t.x > s.x || (t.x === s.x && t.y > s.y), e.id).toBe(true);
    }
  });

  it("draws no arrow through a box that is not one of its ends", () => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    for (const e of edges) {
      const [[x1, y1], [x2, y2]] = segment(e, byId);
      for (const n of nodes) {
        if (n.id === e.source || n.id === e.target) continue;
        for (let i = 0; i <= 100; i += 1) {
          const x = x1 + ((x2 - x1) * i) / 100;
          const y = y1 + ((y2 - y1) * i) / 100;
          const inside = x > n.position.x && x < n.position.x + BOX_W && y > n.position.y && y < n.position.y + BOX_H;
          expect(inside, `${e.id} crosses ${n.id}`).toBe(false);
        }
      }
    }
  });
});

// Grid of unitMaps.js: column = x / COL, row = y / ROW (not exported there, so repeated here).
const COL = 256;
const ROW = 108;

describe.each(UNITS)("map grid of %s", (uid) => {
  const { nodes } = unitMaps[uid];

  it("keeps every node id: a subject id of this unit, in the form uN-N-N", () => {
    for (const n of nodes) {
      expect(n.id, n.id).toMatch(new RegExp(`^${uid}-\\d+-\\d+$`));
      expect(pageById[n.id], n.id).toBeDefined();
    }
  });

  it("gives every node a numeric, non-negative column and row", () => {
    for (const n of nodes) {
      const col = n.position.x / COL;
      const row = n.position.y / ROW;
      expect(Number.isFinite(col), `${n.id} col`).toBe(true);
      expect(Number.isFinite(row), `${n.id} row`).toBe(true);
      expect(col, `${n.id} col`).toBeGreaterThanOrEqual(0);
      expect(row, `${n.id} row`).toBeGreaterThanOrEqual(0);
    }
  });

  it("no two nodes share a column and row", () => {
    const cells = nodes.map((n) => `${n.position.x / COL},${n.position.y / ROW}`);
    expect(new Set(cells).size).toBe(cells.length);
  });
});

describe.each(["u1", "u2", "u3", "u5", "u6", "u7", "u8", "u9"])("unit page of %s", (uid) => {
  const unit = unitById[uid];
  const { nodes, edges } = unitMaps[uid];
  const show = () =>
    render(
      <MemoryRouter>
        <UnitOverview unit={unit} />
      </MemoryRouter>,
    );

  it("shows the h1, then the Reference file(s) line directly after it, then the intro", async () => {
    show();
    await screen.findByRole("heading", { level: 2, name: "Concept map" });
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveTextContent(`Unit ${unit.no}: ${unit.title}`);
    let ref = h1.nextElementSibling;
    if (unitMaterials[uid].length === 0) {
      // A unit with no mapped class-material file (u7) has no Reference line; the intro follows the h1.
      expect(document.querySelector(".unit-ref")).toBeNull();
      expect(ref).toHaveClass("unit-intro");
      ref = h1;
    } else {
      expect(ref).toHaveClass("unit-ref");
      expect(ref.querySelector(".unit-ref-label")).toHaveTextContent("Reference file(s):");
      for (const name of unitMaterials[uid]) expect(ref).toHaveTextContent(name);
    }
    expect(ref.nextElementSibling).toHaveTextContent(`${unit.topicIds.length} topics, ${nodes.length} subjects, about ${unit.hours} hours.`);
  });

  it("renders the map: a named group of subject links in array order, each to its subject", async () => {
    show();
    const map = await screen.findByRole("group", { name: `Concept map of unit ${unit.no}` });
    const links = [...map.querySelectorAll("a.net-node")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual(nodes.map((n) => n.href));
    for (const n of nodes) {
      expect(within(map).getByRole("link", { name: `${n.label} ${n.sub}` })).toHaveAttribute("href", `#/${n.id}`);
    }
    expect(map.querySelector("[aria-current]")).toBeNull();
  });

  it("lists every edge in the Show as list disclosure as label feeds label", async () => {
    show();
    await screen.findByRole("group", { name: `Concept map of unit ${unit.no}` });
    const details = screen.getByText("Show as list").closest("details");
    const items = [...details.querySelectorAll("li")].map((li) => li.textContent);
    const label = (id) => nodes.find((n) => n.id === id).label;
    expect(items).toEqual(edges.map((e) => `${label(e.source)} feeds ${label(e.target)}`));
  });

  it("keeps the topic lists: one h3 per topic, a link to each subject, a check link per topic", async () => {
    show();
    await screen.findByRole("heading", { level: 2, name: "Topics" });
    const topicsSection = screen.getByRole("heading", { level: 2, name: "Topics" }).closest("section");
    const topics = within(topicsSection);
    const h3 = topics.getAllByRole("heading", { level: 3 });
    expect(h3).toHaveLength(unit.topicIds.length);
    unit.topicIds.forEach((tid, i) => expect(h3[i]).toHaveTextContent(`${topicById[tid].no} ${topicById[tid].title}`));
    for (const s of subjectsOf(uid)) {
      expect(topics.getByRole("link", { name: s.title })).toHaveAttribute("href", `/${s.id}`);
    }
    const checks = topics.getAllByRole("link", { name: "Check this topic" });
    expect(checks).toHaveLength(unit.topicIds.length);
    checks.forEach((a, i) => expect(a).toHaveAttribute("href", `/${topicById[unit.topicIds[i]].checkId}`));
  });

  it("has one h1 and no class-material wording outside the reference lines", async () => {
    const { container } = show();
    await screen.findByRole("heading", { level: 2, name: "Concept map" });
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    const clone = container.cloneNode(true);
    clone.querySelectorAll(".unit-ref, .topic-ref").forEach((n) => n.remove());
    expect(SLIDE_REF.test(clone.textContent)).toBe(false);
  });
});
