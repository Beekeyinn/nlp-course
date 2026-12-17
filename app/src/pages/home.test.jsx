import { act, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pageById, subjectsOf, topics, units } from "../../../js/curriculum.js";
import { importantSubjects, isImportantSubject, isImportantTopic } from "../../../js/importance.js";
import { unitFamily } from "../styles/families.js";
import { progress } from "../state/progress.js";
import { registry } from "../subjects/registry.js";
import { routes } from "../routes.jsx";

// Home overview (R83): nine unit cards, honest build state, progress, continue link, Exam focus entry.
function renderHome() {
  const router = createMemoryRouter(routes, { initialEntries: ["/"] });
  render(<RouterProvider router={router} />);
  return router;
}
const reset = () => {
  localStorage.clear();
  progress.reload();
};
beforeEach(reset);
afterEach(reset);

const main = () => within(screen.getByRole("main"));
const cardOf = (u) => main().getByRole("link", { name: `Unit ${u.no}: ${u.title}` }).closest("li");
const seed = (marks, last) => {
  localStorage.setItem("nlp.progress", JSON.stringify(marks));
  localStorage.setItem("nlp.progress.v", "2");
  if (last) localStorage.setItem("nlp.last", last);
  progress.reload();
};

describe("structure", () => {
  it("has one h1 (the site name, so the title is not doubled) and h2 sections before the unit h3s", async () => {
    renderHome();
    await screen.findByRole("main");
    expect(main().getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(main().getByRole("heading", { level: 1 })).toHaveTextContent("AIAC 536 NLP Study");
    expect(main().getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Your progress", "Start with the important topics", "Exam focus", "Units"]);
    expect(main().getAllByRole("heading", { level: 3 })).toHaveLength(9);
  });

  it("lists the nine units with title, hours, topic count and studied count", async () => {
    renderHome();
    await screen.findByRole("main");
    expect(units).toHaveLength(9);
    for (const u of units) {
      const card = within(cardOf(u));
      expect(card.getByRole("link")).toHaveAttribute("href", `/${u.id}`);
      expect(card.getByText(`${u.hours} hours · ${u.topicIds.length} topics`)).toBeInTheDocument();
      expect(card.getByText(`0 of ${subjectsOf(u.id).length} subjects studied`)).toBeInTheDocument();
    }
  });
});

describe("honest build state", () => {
  it("says Built for a unit whose subjects all have pages, and Not built yet for one with none", async () => {
    renderHome();
    await screen.findByRole("main");
    for (const u of units) {
      const subjects = subjectsOf(u.id);
      const built = subjects.filter((s) => Object.hasOwn(registry, s.id)).length;
      const text = within(cardOf(u));
      if (built === 0) expect(text.getByText("Not built yet")).toBeInTheDocument();
      else if (built === subjects.length) expect(text.getByText("Built")).toBeInTheDocument();
      else expect(text.getByText(`${built} of ${subjects.length} subjects built`)).toBeInTheDocument();
    }
    // Every unit is migrated, so every card says Built.
    expect(main().getAllByText("Built")).toHaveLength(units.length);
  });

  it("a unit card links to its unit page", async () => {
    renderHome();
    await screen.findByRole("main");
    const u9 = units.find((u) => u.id === "u9");
    expect(within(cardOf(u9)).getByRole("link")).toHaveAttribute("href", "/u9");
  });
});

describe("progress", () => {
  it("shows overall and per-unit studied counts from stored marks, including old-site marks", async () => {
    seed({ "u1-1-1": true, "u1-1-2": true, "u4-2-3": true, "u9-1-1": true });
    renderHome();
    await screen.findByRole("main");
    expect(main().getByText("4 of 94 subjects studied")).toBeInTheDocument();
    expect(within(cardOf(units[0])).getByText(`2 of ${subjectsOf("u1").length} subjects studied`)).toBeInTheDocument();
    expect(within(cardOf(units[3])).getByText(`1 of ${subjectsOf("u4").length} subjects studied`)).toBeInTheDocument();
    expect(within(cardOf(units[8])).getByText(`1 of ${subjectsOf("u9").length} subjects studied`)).toBeInTheDocument();
  });

  it("the meter is decorative: the words carry the count", async () => {
    seed({ "u1-1-1": true });
    renderHome();
    await screen.findByRole("main");
    const meter = document.querySelector(".home-meter");
    expect(meter).toHaveAttribute("aria-hidden", "true");
    expect(meter.firstElementChild.style.width).toBe(`${100 / 94}%`);
  });

  it("updates when another tab marks a subject", async () => {
    renderHome();
    await screen.findByRole("main");
    act(() => {
      localStorage.setItem("nlp.progress", JSON.stringify({ "u1-1-1": true }));
      localStorage.setItem("nlp.progress.v", "2");
      window.dispatchEvent(new StorageEvent("storage", { key: "nlp.progress" }));
    });
    expect(main().getByText("1 of 94 subjects studied")).toBeInTheDocument();
  });
});

describe("continue and exam focus", () => {
  it("offers to start at Unit 1 before anything was opened", async () => {
    renderHome();
    await screen.findByRole("main");
    expect(main().getByRole("link", { name: `Start with Unit 1: ${units[0].title}` })).toHaveAttribute("href", "/u1");
    expect(main().queryByRole("link", { name: /Continue where you left off/ })).toBeNull();
  });

  it("links to the last opened subject by number and title", async () => {
    seed({}, "u4-2-3");
    renderHome();
    await screen.findByRole("main");
    const link = main().getByRole("link", { name: `Continue where you left off: 4.2.3 ${pageById["u4-2-3"].title}` });
    expect(link).toHaveAttribute("href", "/u4-2-3");
    expect(main().queryByRole("link", { name: /^Start with/ })).toBeNull();
  });

  it("ignores a stored last page that is not a subject", async () => {
    seed({}, "u4");
    renderHome();
    await screen.findByRole("main");
    expect(main().queryByRole("link", { name: /Continue where you left off/ })).toBeNull();
  });

  it("opening a subject then going home offers it", async () => {
    const router = createMemoryRouter(routes, { initialEntries: ["/u4-2-3"] });
    render(<RouterProvider router={router} />);
    await screen.findByRole("checkbox", { name: "Mark this subject as studied" });
    await act(async () => {
      await router.navigate("/");
    });
    expect(await main().findByRole("link", { name: /Continue where you left off: 4\.2\.3/ })).toBeInTheDocument();
  });

  it("has an Exam focus entry that links to /focus", async () => {
    renderHome();
    await screen.findByRole("main");
    const section = within(main().getByRole("region", { name: "Exam focus" }));
    expect(section.getByRole("link", { name: /Exam focus/ })).toHaveAttribute("href", "/focus");
  });
});

// R91: important strip, two-part bar, family marker on unit cards.
describe("important strip", () => {
  const imp = topics.filter((t) => isImportantTopic(t.id));
  const region = () => within(main().getByRole("region", { name: "Start with the important topics" }));

  it("lists the 16 important topics, each linking to its first important subject", async () => {
    renderHome();
    await screen.findByRole("main");
    expect(imp).toHaveLength(16);
    const links = region().getAllByRole("link");
    expect(links).toHaveLength(16);
    imp.forEach((t, i) => {
      expect(links[i]).toHaveAccessibleName(`${t.no} ${t.title}`);
      expect(links[i]).toHaveAttribute("href", `/${t.subjectIds.find(isImportantSubject)}`);
    });
    expect(region().getByText(/^These 16 topics/)).toBeInTheDocument();
  });

  it("prints the studied count of each topic's important subjects, ticks a finished topic and moves the link on", async () => {
    const t = topics.find((x) => x.id === "u4-2");
    const subs = t.subjectIds.filter(isImportantSubject);
    seed({ [subs[0]]: true });
    renderHome();
    await screen.findByRole("main");
    const item = region().getByRole("link", { name: `${t.no} ${t.title}` }).closest("li");
    expect(item).toHaveTextContent(`1 of ${subs.length} important subjects studied`);
    expect(item.querySelector(".home-tick")).toBeNull();
    expect(within(item).getByRole("link")).toHaveAttribute("href", `/${subs[1]}`);

    seed(Object.fromEntries(subs.map((id) => [id, true])));
    renderHome();
    const all = (await screen.findAllByRole("link", { name: `${t.no} ${t.title}` })).at(-1).closest("li");
    expect(all).toHaveTextContent(`${subs.length} of ${subs.length} important subjects studied`);
    const tick = all.querySelector(".home-tick");
    expect(tick).toHaveAttribute("aria-hidden", "true");
    expect(within(all).getByRole("link")).toHaveAttribute("href", `/${subs[0]}`);
  });
});

describe("two-part progress bar", () => {
  it("studied part, then the important-not-studied part, with both numbers printed", async () => {
    const [a, b] = importantSubjects;
    seed({ [a]: true, [b]: true, "u1-1-1": true });
    renderHome();
    await screen.findByRole("main");
    const [done, imp] = document.querySelector(".home-meter").children;
    expect(done.style.width).toBe(`${(100 * 3) / 94}%`);
    expect(imp.style.width).toBe(`${(100 * (importantSubjects.length - 2)) / 94}%`);
    expect(main().getByText("3 of 94 subjects studied")).toBeInTheDocument();
    expect(main().getByText("Studied: 3")).toBeInTheDocument();
    expect(main().getByText(`Important, not studied yet: ${importantSubjects.length - 2} of ${importantSubjects.length}`)).toBeInTheDocument();
    expect(document.querySelector(".home-meter")).toHaveAttribute("aria-hidden", "true");
    expect(document.querySelectorAll(".home-legend [aria-hidden='true']")).toHaveLength(2);
  });

  it("with no marks the whole important part is still to do and the bar never exceeds 100%", async () => {
    renderHome();
    await screen.findByRole("main");
    const [done, imp] = document.querySelector(".home-meter").children;
    expect(done.style.width).toBe("0%");
    expect(parseFloat(imp.style.width) + parseFloat(done.style.width)).toBeLessThanOrEqual(100);
    expect(main().getByText(`Important, not studied yet: ${importantSubjects.length} of ${importantSubjects.length}`)).toBeInTheDocument();
  });
});

describe("unit family marker", () => {
  it("every unit card sets --fam from its family token and has a decorative square marker, the name unchanged", async () => {
    renderHome();
    await screen.findByRole("main");
    for (const u of units) {
      const card = cardOf(u);
      expect(card.style.getPropertyValue("--fam")).toBe(`var(${unitFamily(u.id)})`);
      const marker = card.querySelector(".fam-dot");
      expect(marker).toHaveAttribute("aria-hidden", "true");
      expect(within(card).getByRole("link")).toHaveAccessibleName(`Unit ${u.no}: ${u.title}`);
    }
  });
});

// Last in the file: it resets the module graph, which the lazy routes of earlier tests would pick up.
describe("build state with no migrated subject in a unit", () => {
  it("says Not built yet for a unit with no migrated subject", async () => {
    // No real unit is unbuilt now: load the app against a migrated list without unit 8.
    vi.resetModules();
    const real = await vi.importActual("../../../js/units/migrated.js");
    vi.doMock("../../../js/units/migrated.js", () => ({ MIGRATED_SUBJECTS: real.MIGRATED_SUBJECTS.filter((id) => !id.startsWith("u8-")) }));
    try {
      const { routes: fresh } = await import("../routes.jsx");
      render(<RouterProvider router={createMemoryRouter(fresh, { initialEntries: ["/"] })} />);
      await screen.findByRole("main");
      expect(within(cardOf(units.find((u) => u.id === "u8"))).getByText("Not built yet")).toBeInTheDocument();
      expect(main().getAllByText("Built")).toHaveLength(units.length - 1);
    } finally {
      vi.doUnmock("../../../js/units/migrated.js");
      vi.resetModules();
    }
  });
});
