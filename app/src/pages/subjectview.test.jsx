import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkCompute, checkQuestions, checkValues } from "../test/fixtures/check.js";
import { registry } from "../subjects/registry.js";
import { subjectsOf, unitById } from "../../../js/curriculum.js";
import { UnitOverview } from "./UnitOverview.jsx";
import { MIGRATED_SUBJECTS } from "../../../js/units/migrated.js";
import { SubjectRoute } from "./SubjectRoute.jsx";
import { SubjectView } from "./SubjectView.jsx";

const TITLE = "Scaled dot-product attention";
const flush = () => act(async () => {});

// SubjectPage reads router hooks, so every fake render sits inside a MemoryRouter.
const inRouter = (ui) => <MemoryRouter initialEntries={["/fake"]}>{ui}</MemoryRouter>;
const view = (props) => render(inRouter(<SubjectView {...props} />));

// Minimal subject: theory only. Bind gives empty values.
const minimal = (id = "fake-min", title = "Minimal subject") => ({
  subject: { id, title, theory: [{ label: "Only", points: ["One point."] }] },
});
// R72: a registry load resolves { subject, bind }. The wrapper adds the bind unless the fake load result already has one or is not a module.
const emptyBind = () => ({ values: {}, compute: null });
const entryOf = (load, figures = {}, bind = emptyBind) => ({
  load: () => Promise.resolve(load()).then((m) => (m ? { bind, ...m } : m)),
  figures,
});

let errorSpy;
beforeEach(() => {
  errorSpy = vi.spyOn(console, "error");
});
afterEach(() => {
  try {
    expect(errorSpy).not.toHaveBeenCalled();
  } finally {
    errorSpy.mockRestore();
  }
});

function renderRoute(path) {
  const router = createMemoryRouter([{ path: "/:pageId/:section?", element: <SubjectRoute /> }], { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

// Section headings (h2) in DOM order, without the decorative section number. Only the active tab's panel is in the accessible tree.
const sectionHeadings = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent.replace(/^\d+/, "").trim());
const clickTab = async (user, name) => user.click(await screen.findByRole("tab", { name }));

describe("registry shape", () => {
  it("holds exactly the migrated subjects, the same list as js/units/migrated.js", () => {
    expect(Object.keys(registry).sort()).toEqual([...MIGRATED_SUBJECTS].sort());
    expect(new Set(Object.keys(registry)).size).toBe(MIGRATED_SUBJECTS.length);
  });

  it("every Unit 1-4 curriculum subject is in the registry", () => {
    for (const u of ["u1", "u2", "u3", "u4"]) {
      for (const sub of subjectsOf(u)) expect(registry[sub.id], sub.id).toBeDefined();
    }
  });

  it("every entry has load and both lazy figures, and no static bind (R72)", () => {
    for (const id of Object.keys(registry)) {
      const e = registry[id];
      expect(typeof e.load, id).toBe("function");
      expect(e.bind, id).toBeUndefined();
      for (const key of ["intuition", "see"]) expect(e.figures[key]?.$$typeof, `${id} ${key}`).toBe(Symbol.for("react.lazy"));
    }
  });

  it("the entry has load and lazy figures (React.lazy objects, not imported modules)", () => {
    const e = registry["u4-2-2"];
    expect(typeof e.load).toBe("function");
    for (const key of ["intuition", "see"]) expect(e.figures[key].$$typeof).toBe(Symbol.for("react.lazy"));
  });

  it("load resolves to { subject, bind } with a subject whose id is u4-2-2 (R72)", async () => {
    const mod = await registry["u4-2-2"].load();
    expect(mod.subject.id).toBe("u4-2-2");
    expect(mod.subject.title).toBe(TITLE);
    expect(typeof mod.bind).toBe("function");
    const bound = mod.bind(mod.subject);
    expect(bound.values).toBeTruthy();
    expect(bound).toHaveProperty("compute");
  });
});

describe("curriculum title (R58)", () => {
  it("uses the curriculum title as the h1 when the text title differs,", async () => {
    const entry = entryOf(async () => ({
      subject: { ...minimal("u1-3-1", "Part-of-speech tagging").subject, seeIt: { steps: [{ caption: "a" }] } },
    }), { see: () => null });
    view({ id: "u1-3-1", entry });
    const h1 = await screen.findByRole("heading", { level: 1 });
    expect(h1).toHaveTextContent(/^POS tagging$/);
    expect(screen.queryByText("Part-of-speech tagging")).toBeNull();
  });
});

describe("SubjectRoute at /u4-2-2", () => {
  it("shows Loading… under exactly one h1 first, then the page with one h1; each tab shows its own sections", async () => {
    const user = userEvent.setup();
    renderRoute("/u4-2-2");
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Scaled dot-product attention");

    await screen.findByRole("heading", { level: 2, name: "Theory" });
    expect(screen.queryByText("Loading…")).toBeNull();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(TITLE);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Learn", "Understand", "Exam"]);
    expect(sectionHeadings()).toEqual(["Theory", "Work it out"]);

    await clickTab(user, "Understand");
    expect(sectionHeadings()).toEqual(["Intuition", "See it", "Check"]);
    await clickTab(user, "Exam");
    expect(sectionHeadings()).toEqual(["Exam", "Practise"]);
  });

  it("the Intuition figure is drawn after its lazy chunk loads", async () => {
    const user = userEvent.setup();
    renderRoute("/u4-2-2");
    await clickTab(user, "Understand");
    expect(await screen.findByRole("group", { name: "Softmax weights against key size" })).toBeInTheDocument();
  });
});

describe("SubjectView load failures", () => {
  it("a rejected load shows the message and Try again, and Try again moves focus to the heading", async () => {
    const user = userEvent.setup();
    const load = vi.fn().mockRejectedValueOnce(new Error("chunk failed")).mockResolvedValue(minimal());
    view({ id: "fake-min", entry: entryOf(load) });
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("This subject could not be loaded.");
    expect(alert).toHaveTextContent("chunk failed");
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();

    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    await screen.findByRole("heading", { level: 2, name: "Theory" });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("Try again hands focus to the new heading with preventScroll, so the page does not jump", async () => {
    const user = userEvent.setup();
    const load = vi.fn().mockRejectedValueOnce(new Error("chunk failed")).mockResolvedValue(minimal());
    view({ id: "fake-min", entry: entryOf(load) });
    const alert = await screen.findByRole("alert");
    const focusSpy = vi.spyOn(HTMLElement.prototype, "focus");
    try {
      await user.click(within(alert).getByRole("button", { name: "Try again" }));
      await screen.findByRole("heading", { level: 2, name: "Theory" });
      const h1 = screen.getByRole("heading", { level: 1 });
      expect(h1).toHaveFocus();
      const onH1 = focusSpy.mock.calls.filter((_, i) => focusSpy.mock.contexts[i] === h1);
      expect(onH1.length).toBeGreaterThan(0);
      for (const args of onH1) expect(args[0]).toEqual({ preventScroll: true });
    } finally {
      focusSpy.mockRestore();
    }
  });

  it("a rejection with no reason still shows a readable message", async () => {
    view({ id: "fake-min", entry: entryOf(vi.fn().mockRejectedValue(undefined)) });
    expect(await screen.findByRole("alert")).toHaveTextContent("Unknown error");
  });

  it("a failed bind import is a load error with Try again, and Try again retries it (R72)", async () => {
    const user = userEvent.setup();
    const load = vi.fn().mockRejectedValueOnce(new Error("Failed to fetch dynamically imported module: u1-1-1.js")).mockResolvedValue(minimal());
    view({ id: "fake-min", entry: entryOf(load) });
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Failed to fetch dynamically imported module");
    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    await screen.findByRole("heading", { level: 2, name: "Theory" });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("a bind that throws on the loaded subject is reported as a load error", async () => {
    const bind = () => {
      throw new Error("bind exploded");
    };
    view({ id: "fake-min", entry: entryOf(async () => minimal(), {}, bind) });
    expect(await screen.findByRole("alert")).toHaveTextContent("bind exploded");
  });

  it("a module without a bind function is reported as a load error", async () => {
    view({ id: "fake-min", entry: { load: async () => minimal(), figures: {} } });
    expect(await screen.findByRole("alert")).toHaveTextContent("The subject has no bind function.");
  });

  it("a module without a subject export is reported as a load error", async () => {
    view({ id: "fake-min", entry: entryOf(vi.fn().mockResolvedValue({})) });
    expect(await screen.findByRole("alert")).toHaveTextContent("The subject text has no subject export.");
  });
});

describe("SubjectView stale loads", () => {
  it("a load for the previous id that resolves after the id changed never replaces the new page", async () => {
    let release;
    const gate = new Promise((r) => {
      release = r;
    });
    const entryA = entryOf(() => gate.then(() => minimal("fake-a", "Subject A")));
    const entryB = entryOf(async () => minimal("fake-b", "Subject B"));
    const { rerender } = view({ id: "fake-a", entry: entryA });
    await flush(); // A's load must start (and wait on the gate) before the id changes
    rerender(inRouter(<SubjectView id="fake-b" entry={entryB} />));

    await screen.findByRole("heading", { level: 1, name: "Subject B" });
    await act(async () => release());
    await flush();
    expect(screen.getByRole("heading", { level: 1, name: "Subject B" })).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByText("Subject A")).toBeNull();
  });

  it("a load still pending when the view unmounts resolves quietly", async () => {
    let release;
    const gate = new Promise((r) => {
      release = r;
    });
    const { unmount } = view({ id: "fake-a", entry: entryOf(() => gate.then(() => minimal("fake-a"))) });
    unmount();
    await act(async () => release());
    await flush();
    expect(document.body.textContent).toBe("");
  });
});

describe("SubjectView sections", () => {
  it("a subject with only theory shows only the Theory section, and no tabs", async () => {
    view({ id: "fake-min", entry: entryOf(async () => minimal()) });
    await screen.findByRole("heading", { level: 2, name: "Theory" });
    expect(sectionHeadings()).toEqual(["Theory"]);
    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("no See section when the entry has no See figure, even if the text has seeIt steps", async () => {
    const user = userEvent.setup();
    const load = async () => ({
      subject: { id: "fake-c", title: "Checked", theory: [{ label: "L", points: ["P."] }], seeIt: { steps: [{ caption: "a" }, { caption: "b" }] }, check: checkQuestions },
    });
    view({ id: "fake-c", entry: entryOf(load, {}, () => ({ values: checkValues, compute: checkCompute })) });
    await clickTab(user, "Understand");
    await screen.findByRole("heading", { level: 2, name: "Check" });
    expect(sectionHeadings()).toEqual(["Check"]);
    expect(screen.queryByRole("heading", { level: 2, name: "See it" })).toBeNull();
  });

  it("an empty exam list and a missing trainer add no Exam or Practise section", async () => {
    const load = async () => ({ subject: { id: "fake-e", title: "Empty", theory: [{ label: "L", points: ["P."] }], exam: [] } });
    view({ id: "fake-e", entry: entryOf(load) });
    await screen.findByRole("heading", { level: 2, name: "Theory" });
    expect(sectionHeadings()).toEqual(["Theory"]);
  });
});

describe("SubjectView reads load and bind when the effect runs (R52)", () => {
  it("calls load synchronously in the effect, before any promise settles", () => {
    const load = vi.fn(() => new Promise(() => {}));
    view({ id: "fake-sync", entry: entryOf(load) });
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe("UnitOverview no-topics branch (R52)", () => {
  it("renders the h1 'Unit {no}: {title}' and the not-written note", () => {
    const unit = { ...unitById.u4, topicIds: [] };
    render(inRouter(<UnitOverview unit={unit} />));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(`Unit ${unit.no}: ${unit.title}`);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(`Unit 4: ${unit.title}`);
    expect(screen.getByText("This unit has not been written yet.")).toBeInTheDocument();
  });
});
