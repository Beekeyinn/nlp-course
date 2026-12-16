// R91 colour: importance dot and tint, unit family markers, and the rule that figures, formulas and Check options never use them.
import { render, screen, waitFor, within } from "@testing-library/react";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { pageById, subjectsOf, topicById, units } from "../../../js/curriculum.js";
import { isImportantSubject, isImportantTopic } from "../../../js/importance.js";
import { focusGroups } from "../../../js/focus/index.js";
import { routes } from "../routes.jsx";
import { FAMILIES, familyStyle, unitFamily } from "../styles/families.js";
import { ImportantDot, TitleRow } from "./ImportantTag.jsx";

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}
// Lazy focus chunk: its loading state shows "Loading…" until the page itself mounts.
const focusLoaded = () => waitFor(() => expect(screen.queryByText("Loading…")).toBeNull());

describe("ImportantDot and TitleRow", () => {
  it("the dot is decorative: hidden from assistive tech, no text, no tab stop", () => {
    const { container } = render(<ImportantDot />);
    const dot = container.firstElementChild;
    expect(dot).toHaveClass("imp-dot");
    expect(dot).toHaveAttribute("aria-hidden", "true");
    expect(dot.textContent).toBe("");
    expect(dot).not.toHaveAttribute("tabindex");
  });

  it("TitleRow puts the dot first, then the heading, then the pill; the heading name is unchanged", () => {
    const { container } = render(
      <TitleRow important>
        <h2>Self-attention</h2>
      </TitleRow>,
    );
    const row = container.querySelector(".title-row");
    expect([...row.children].map((c) => c.className || c.tagName)).toEqual(["imp-dot", "H2", "important-tag"]);
    expect(screen.getByRole("heading", { level: 2 })).toHaveAccessibleName("Self-attention");
    expect(screen.getAllByText("Important")).toHaveLength(1);
  });

  it("a plain heading gets no dot", () => {
    const { container } = render(
      <TitleRow important={false}>
        <h2>Plain</h2>
      </TitleRow>,
    );
    expect(container.querySelector(".imp-dot")).toBeNull();
  });
});

describe("sidebar rows", () => {
  it("important subject and topic rows carry data-important and a hidden dot; plain rows carry neither; names are unchanged", async () => {
    renderAt("/u2-3-2");
    const nav = await screen.findByRole("navigation", { name: "Contents" });
    const link = within(nav).getByRole("link", { name: /TF-IDF/ });
    expect(link).toHaveAttribute("data-important", "true");
    expect(link.querySelector(":scope > .imp-dot")).toHaveAttribute("aria-hidden", "true");
    expect(link).toHaveAccessibleName(/^2\.3\.2 TF-IDF ?, Important$/);
    const topic = within(nav).getByRole("button", { name: /TF-IDF and vector space models/ });
    expect(topic).toHaveAttribute("data-important", "true");
    expect(topic.querySelector(":scope > .imp-dot")).not.toBeNull();
    const plain = within(nav).getByRole("link", { name: /Bag of words/ });
    expect(plain).not.toHaveAttribute("data-important");
    expect(plain.querySelector(".imp-dot")).toBeNull();
    const plainTopic = within(nav).getByRole("button", { name: /Statistical NLP fundamentals/ });
    expect(plainTopic).not.toHaveAttribute("data-important");
    expect(plainTopic.querySelector(".imp-dot")).toBeNull();
  });

  it("every important row in the sidebar matches the priority list", async () => {
    renderAt("/u4-2-1");
    const nav = await screen.findByRole("navigation", { name: "Contents" });
    for (const row of nav.querySelectorAll("[data-important]")) {
      const key = row.dataset.navKey.slice(2);
      expect(topicById[key] ? isImportantTopic(key) : isImportantSubject(key)).toBe(true);
    }
    expect(nav.querySelectorAll("[data-important]").length).toBeGreaterThan(0);
  });

  it("unit group buttons carry their family: --fam and a hidden square marker, name unchanged", async () => {
    renderAt("/");
    const nav = await screen.findByRole("navigation", { name: "Contents" });
    for (const u of units) {
      const btn = within(nav).getByRole("button", { name: new RegExp(`^${u.no} ${u.title}`) });
      expect(btn.style.getPropertyValue("--fam")).toBe(`var(${unitFamily(u.id)})`);
      expect(btn.querySelector(".fam-dot")).toHaveAttribute("aria-hidden", "true");
      expect(btn).toHaveAccessibleName(`${u.no} ${u.title}`);
    }
  });
});

describe("unit pages", () => {
  it("the map page sets the family on its page and a rule class on the h1", async () => {
    renderAt("/u4");
    const main = within(screen.getByRole("main"));
    const h1 = await main.findByRole("heading", { level: 1 });
    expect(h1).toHaveClass("fam-rule");
    expect(h1.closest(".page").style.getPropertyValue("--fam")).toBe(`var(${FAMILIES.u4})`);
    const subject = await main.findByRole("link", { name: "Multi-head attention" });
    const li = subject.closest("li");
    expect(li).toHaveAttribute("data-important", "true");
    expect(li.querySelector(":scope > .imp-dot")).toHaveAttribute("aria-hidden", "true");
    const plain = main.getByRole("link", { name: pageById["u4-1-1"].title, selector: ".unit-subjects a" }).closest("li");
    expect(plain).not.toHaveAttribute("data-important");
    expect(plain.querySelector(".imp-dot")).toBeNull();
  });

  it("the stub page does the same for a unit without a map", async () => {
    renderAt("/u6");
    const main = within(screen.getByRole("main"));
    const h1 = await main.findByRole("heading", { level: 1 });
    expect(h1).toHaveClass("fam-rule");
    expect(h1.closest(".page").style.getPropertyValue("--fam")).toBe(`var(${FAMILIES.u6})`);
    const rows = [...document.querySelectorAll(".unit-subjects li")];
    const important = subjectsOf("u6").filter((s) => isImportantSubject(s.id)).length;
    expect(rows.filter((r) => r.hasAttribute("data-important"))).toHaveLength(important);
    expect(rows.filter((r) => r.querySelector(":scope > .imp-dot"))).toHaveLength(important);
  });
});

describe("exam focus", () => {
  it("each group heading carries its unit's family; the overview group section sets --fam", async () => {
    renderAt("/focus");
    await focusLoaded();
    for (const g of focusGroups) {
      const section = document.getElementById(g.id.replace(/^fg-/, ""));
      expect(section.style.getPropertyValue("--fam")).toBe(`var(${unitFamily(g.id.replace(/^fg-/, ""))})`);
      expect(section.querySelector("h2")).toHaveClass("fam-rule");
    }
  });

  it("a focus card keeps the pill row but has no tint mark and no dot (every focus topic is important)", async () => {
    renderAt("/focus");
    await focusLoaded();
    const cards = [...document.querySelectorAll("article.fo-topic")];
    expect(cards.length).toBeGreaterThan(0);
    for (const c of cards) {
      expect(c).not.toHaveAttribute("data-important");
      expect(c.querySelector(".imp-dot")).toBeNull();
    }
    expect(cards.some((c) => c.querySelector(".title-row"))).toBe(true);
  });

  it("the group page h1 carries the family", async () => {
    renderAt("/focus-fg-u4");
    await focusLoaded();
    const h1 = await within(screen.getByRole("main")).findByRole("heading", { level: 1 });
    expect(h1).toHaveClass("fam-rule");
    expect(h1.closest(".page").style.getPropertyValue("--fam")).toBe(`var(${FAMILIES.u4})`);
  });
});

describe("familyStyle", () => {
  it("returns the custom property for a unit, subject or topic id and nothing otherwise", () => {
    expect(familyStyle("u9")).toEqual({ "--fam": "var(--fam-responsible)" });
    expect(familyStyle("u3-2-1")).toEqual({ "--fam": "var(--fam-neural)" });
    expect(familyStyle("focus")).toBeUndefined();
    expect(familyStyle(null)).toBeUndefined();
  });
});

// Figures, formulas, Check options and subject content keep concept colour only (DESIGN 1.4 #2, R90).
describe("no chrome colour inside figures, formulas or Check options", () => {
  const root = join(process.cwd(), "app/src");
  const walk = (dir) =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) return walk(p);
      return /\.(css|jsx?)$/.test(f) && !/\.test\./.test(f) ? [p] : [];
    });
  const files = ["figures", "sections", "math", "subjects"].flatMap((d) => walk(join(root, d))).concat(join(root, "subject/subject.css"));
  const banned = /--fam-|--ft-|--c-imp|--on-imp|--imp-tint|families\.js|\bfam-dot\b|\bfam-rule\b|\bimp-dot\b|\bimportant-tag\b|ImportantTag/;

  it("scans a real set of files", () => {
    expect(files.length).toBeGreaterThan(30);
    expect(files.some((f) => f.endsWith("check.css"))).toBe(true);
    expect(files.some((f) => f.endsWith("figures.css"))).toBe(true);
    expect(files.some((f) => f.endsWith("math.css"))).toBe(true);
  });

  it("uses no family, file-type or importance token, class or helper", () => {
    const hits = files.filter((f) => banned.test(readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")));
    expect(hits).toEqual([]);
  });
});
