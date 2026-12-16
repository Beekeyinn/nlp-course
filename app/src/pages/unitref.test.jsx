// Reference-file line after the unit h1: next sibling, every name, absent when unmapped; both overview components.
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { unitById } from "../../../js/curriculum.js";
import { SLIDE_REF } from "../../../tests/lib/patterns.js";
import { unitMaterials } from "../../../js/unitMaterials.js";
import { UnitOverview } from "./UnitOverview.jsx";
import { UnitOverviewStub } from "./UnitOverviewStub.jsx";

const show = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);
const ref = () => screen.getByRole("heading", { level: 1 }).nextElementSibling;

describe("unit reference line", () => {
  it("is the h1's next sibling and lists every mapped name (full overview, unit 4)", async () => {
    show(<UnitOverview unit={unitById.u4} />);
    await screen.findByRole("heading", { level: 2, name: "Concept map" });
    const p = ref();
    expect(p).toHaveClass("unit-ref");
    expect(p.querySelector(".unit-ref-label")).toHaveTextContent("Reference file(s):");
    for (const n of unitMaterials.u4) expect(p).toHaveTextContent(n);
  });

  it("is the h1's next sibling in the stub (unit 1)", () => {
    show(<UnitOverviewStub unit={unitById.u1} />);
    const p = ref();
    expect(p).toHaveClass("unit-ref");
    for (const n of unitMaterials.u1) expect(p).toHaveTextContent(n);
  });

  it("renders nothing for a unit with no mapped files (unit 7)", () => {
    show(<UnitOverviewStub unit={unitById.u7} />);
    expect(document.querySelector(".unit-ref")).toBeNull();
    expect(screen.queryByText("Reference file(s):")).toBeNull();
  });

  it("passes the site SLIDE_REF lint for every unit and has no data-source", () => {
    for (const [id, names] of Object.entries(unitMaterials)) {
      const { container, unmount } = show(<UnitOverviewStub unit={unitById[id]} />);
      const p = container.querySelector(".unit-ref");
      if (p) {
        expect(SLIDE_REF.test(p.textContent), id).toBe(false);
        expect(p.hasAttribute("data-source")).toBe(false);
      } else expect(names).toHaveLength(0);
      unmount();
    }
  });
});
