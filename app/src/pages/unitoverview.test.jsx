// UnitOverview through the real router: the lazy fallback, the unit 4 map and topics, unmapped units, and a failing map.
// The first test renders /u4 cold, so it must stay first in this file: React.lazy only shows its fallback on the first load.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pageById, subjectsOf, topicById, unitById } from "../../../js/curriculum.js";
import { routes } from "../routes.jsx";
import { UnitOverview } from "./UnitOverview.jsx";
import { unitMaps } from "./unitMaps.js";

// Lets a test make the real Network throw, to exercise the figure boundary. Off by default.
const flags = vi.hoisted(() => ({ failNetwork: false }));
vi.mock("../figures/Network.jsx", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    Network(props) {
      if (flags.failNetwork) throw new Error("network failed (test)");
      return actual.Network(props);
    },
  };
});

const U4_TITLE = "Unit 4: Attention Mechanisms and Transformers";
const U4_INTRO = "4 topics, 13 subjects, about 6 hours.";

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

afterEach(() => {
  flags.failNetwork = false;
});

describe("unit 4 lazy load", () => {
  it("shows one h1 and a Loading status first, then the overview", async () => {
    renderAt("/u4");
    const main = within(screen.getByRole("main"));
    expect(main.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(main.getByRole("heading", { level: 1, name: U4_TITLE })).toBeInTheDocument();
    expect(main.getByRole("status")).toHaveTextContent("Loading…");
    expect(main.queryByRole("heading", { level: 2, name: "Concept map" })).toBeNull();

    expect(await main.findByRole("heading", { level: 2, name: "Concept map" })).toBeInTheDocument();
    expect(main.queryByRole("status")).toBeNull();
    expect(main.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(main.getByRole("heading", { level: 1, name: U4_TITLE })).toBeInTheDocument();
  });
});

describe("unit 4 overview", () => {
  it("has one h1, the intro line, and the Concept map and Topics headings", async () => {
    renderAt("/u4");
    const main = within(await screen.findByRole("main"));
    await main.findByRole("heading", { level: 2, name: "Concept map" });
    expect(main.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(main.getByRole("heading", { level: 1 })).toHaveTextContent(U4_TITLE);
    expect(main.getByText(U4_INTRO)).toBeInTheDocument();
    expect(main.getByRole("heading", { level: 2, name: "Topics" })).toBeInTheDocument();
  });

  it("the map is a named group with 13 subject links, each to its subject and named title then number", async () => {
    renderAt("/u4");
    const map = await screen.findByRole("group", { name: "Concept map of unit 4" });
    // xyflow adds its attribution <a> inside the same group: count only the subject links (href "#/...").
    const links = within(map).getAllByRole("link").filter((a) => a.getAttribute("href")?.startsWith("#/"));
    expect(links).toHaveLength(13);
    for (const n of unitMaps.u4.nodes) {
      const link = within(map).getByRole("link", { name: `${n.label} ${n.sub}` });
      expect(link).toHaveAttribute("href", `#/${n.id}`);
    }
  });

  it("each of the 13 subjects has a router link named by its title, to /<id>", async () => {
    renderAt("/u4");
    const main = within(await screen.findByRole("main"));
    await main.findByRole("heading", { level: 2, name: "Topics" });
    for (const s of subjectsOf("u4")) {
      expect(main.getByRole("link", { name: s.title })).toHaveAttribute("href", `/${s.id}`);
    }
  });

  it("four topic h3 headings, each numbered and titled from the curriculum", async () => {
    renderAt("/u4");
    const main = within(await screen.findByRole("main"));
    await main.findByRole("heading", { level: 2, name: "Topics" });
    const topics = unitById.u4.topicIds.map((tid) => topicById[tid]);
    const h3 = main.getAllByRole("heading", { level: 3 });
    expect(h3).toHaveLength(4);
    topics.forEach((t, i) => expect(h3[i]).toHaveTextContent(`${t.no} ${t.title}`));
  });

  it("each topic with a check has a Check this topic link to its check page", async () => {
    renderAt("/u4");
    const main = within(await screen.findByRole("main"));
    await main.findByRole("heading", { level: 2, name: "Topics" });
    const checks = main.getAllByRole("link", { name: "Check this topic" });
    expect(checks).toHaveLength(4);
    checks.forEach((link, i) => expect(link).toHaveAttribute("href", `/${topicById[unitById.u4.topicIds[i]].checkId}`));
  });

  it("the Show as list disclosure holds 14 relations read as label feeds label", async () => {
    renderAt("/u4");
    const main = within(await screen.findByRole("main"));
    await main.findByRole("heading", { level: 2, name: "Concept map" });
    const details = main.getByText("Show as list").closest("details");
    expect(details).toHaveClass("net-list");
    expect(details).not.toHaveAttribute("open");
    const items = [...details.querySelectorAll("li")].map((li) => li.textContent);
    expect(items).toHaveLength(14);
    expect(items).toHaveLength(unitMaps.u4.edges.length);
    const label = (id) => unitMaps.u4.nodes.find((n) => n.id === id).label;
    unitMaps.u4.edges.forEach((e, i) => expect(items[i]).toBe(`${label(e.source)} feeds ${label(e.target)}`));
  });

  it("the page passes no currentId, so no map node carries aria-current", async () => {
    renderAt("/u4");
    const map = await screen.findByRole("group", { name: "Concept map of unit 4" });
    expect(map.querySelector("[aria-current]")).toBeNull();
  });
});

describe("unit 4 map data", () => {
  it("has 13 nodes covering every subject of unit 4 exactly once, labelled from the curriculum", () => {
    const ids = unitMaps.u4.nodes.map((n) => n.id);
    expect(ids).toHaveLength(13);
    expect(new Set(ids).size).toBe(13);
    expect([...ids].sort()).toEqual(subjectsOf("u4").map((s) => s.id).sort());
    for (const n of unitMaps.u4.nodes) {
      expect(n.label).toBe(pageById[n.id].title);
      expect(n.sub).toBe(pageById[n.id].no);
    }
  });

  it("has 14 edges (at most 20), each between two node ids", () => {
    const ids = new Set(unitMaps.u4.nodes.map((n) => n.id));
    expect(unitMaps.u4.edges.length).toBe(14);
    expect(unitMaps.u4.edges.length).toBeLessThanOrEqual(20);
    for (const e of unitMaps.u4.edges) {
      expect(ids.has(e.source)).toBe(true);
      expect(ids.has(e.target)).toBe(true);
    }
  });
});

describe("unit 4 map order (the nodes array is the tab order)", () => {
  const nodes = unitMaps.u4.nodes;

  it("nodes are sorted by x, then y: column by column, top to bottom inside a column", () => {
    const sorted = [...nodes].sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y);
    expect(nodes.map((n) => n.id)).toEqual(sorted.map((n) => n.id));
  });

  it("within each column the y positions increase strictly", () => {
    const columns = new Map();
    for (const n of nodes) columns.set(n.position.x, [...(columns.get(n.position.x) ?? []), n.position.y]);
    expect(columns.size).toBeGreaterThan(1);
    for (const ys of columns.values()) {
      for (let i = 1; i < ys.length; i += 1) expect(ys[i]).toBeGreaterThan(ys[i - 1]);
    }
  });

  it("the DOM order of the 13 map links equals the array order", async () => {
    renderAt("/u4");
    const map = await screen.findByRole("group", { name: "Concept map of unit 4" });
    const hrefs = [...map.querySelectorAll("a.net-node")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(nodes.map((n) => n.href));
  });
});

describe("a unit with no map keeps the stub", () => {
  // Every real unit has a map now, so unit 8's entry is dropped for these tests and put back after.
  const saved = unitMaps.u8;
  beforeEach(() => {
    delete unitMaps.u8;
  });
  afterEach(() => {
    unitMaps.u8 = saved;
  });

  it("shows one h1, its topics and subjects as links, and no map", async () => {
    renderAt("/u8");
    const main = within(screen.getByRole("main"));
    // The whole unit page is lazy: wait for the first topic link, which only the loaded page has.
    await main.findByRole("link", { name: topicById["u8-1"].title });
    expect(main.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(main.getByRole("heading", { level: 1, name: `Unit 8: ${unitById.u8.title}` })).toBeInTheDocument();
    for (const tid of unitById.u8.topicIds) {
      expect(main.getByRole("link", { name: topicById[tid].title })).toHaveAttribute("href", `/${tid}`);
    }
    const first = subjectsOf("u8")[0];
    expect(main.getByRole("link", { name: first.title })).toHaveAttribute("href", `/${first.id}`);
    expect(main.queryByRole("heading", { level: 2, name: "Concept map" })).toBeNull();
    expect(document.querySelector(".network")).toBeNull();
  });
});

describe("unit overview edge cases", () => {
  it("a unit with a map but no written topics shows the not-written message", () => {
    const unit = { id: "u4", no: 4, title: "Empty unit", hours: 1, topicIds: [] };
    render(
      <MemoryRouter>
        <UnitOverview unit={unit} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Unit 4: Empty unit" })).toBeInTheDocument();
    expect(screen.getByText("This unit has not been written yet.")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Concept map of unit 4" })).toBeNull();
  });

  it("SubjectRoute loads UnitOverview lazily, so the xyflow code never sits in the entry chunk", () => {
    const src = readFileSync(join(__dirname, "SubjectRoute.jsx"), "utf8");
    expect(src).not.toMatch(/^import\s[^;]*\bUnitOverview\b/m);
    expect(src).toMatch(/lazy\(\(\)\s*=>\s*import\("\.\/UnitOverview\.jsx"\)/);
  });
});

describe("failing concept map", () => {
  it("shows the figure boundary with Try again while the topics list still renders", async () => {
    const user = userEvent.setup();
    const errs = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      flags.failNetwork = true;
      renderAt("/u4");
      const main = within(screen.getByRole("main"));
      const alert = await main.findByRole("alert");
      expect(alert).toHaveTextContent("The figure could not be drawn. The text below still explains this step.");

      expect(main.getByRole("heading", { level: 2, name: "Topics" })).toBeInTheDocument();
      expect(main.getAllByRole("heading", { level: 3 })).toHaveLength(4);
      expect(main.getByRole("link", { name: subjectsOf("u4")[0].title })).toHaveAttribute("href", `/${subjectsOf("u4")[0].id}`);
      expect(main.getByRole("heading", { level: 1, name: U4_TITLE })).toBeInTheDocument();

      flags.failNetwork = false;
      await user.click(within(alert).getByRole("button", { name: "Try again" }));
      expect(await main.findByRole("group", { name: "Concept map of unit 4" })).toBeInTheDocument();
      expect(main.queryByRole("alert")).toBeNull();
    } finally {
      errs.mockRestore();
    }
  });
});
