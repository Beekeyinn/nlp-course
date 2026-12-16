import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

// DESIGN 6.11: an emptied number box never alerts and keeps the last good value; a typed invalid value alerts; blur restores the mirrored value.

const alerts = () => screen.queryAllByRole("alert").filter((el) => el.textContent.trim() !== "");
const page = () => document.body.textContent;
const boxes = () => [...document.querySelectorAll('input[type="number"]')];
const nameOf = (box, i) => box.getAttribute("aria-label") ?? `box ${i}`;

// Value the box must reject: out of its own range, one step beyond max (else below min).
function invalidFor(box) {
  if (box.max !== "") return String(Number(box.max) + 1000);
  if (box.min !== "") return String(Number(box.min) - 1000);
  throw new Error("number box has neither max nor min: pass invalid(box)");
}

// Empty-draft contract, all number boxes. renderFigure() = real bind() props; invalid(box) = text to reject, default out of range.
export function emptyDraftSuite(renderFigure, { invalid = invalidFor } = {}) {
  describe("emptied number box (DESIGN 6.11)", () => {
    it("has at least one number box", () => {
      renderFigure();
      expect(boxes().length).toBeGreaterThan(0);
    });

    it("emptying a box: no alert, not aria-invalid, text stays empty with focus, printed numbers unchanged", async () => {
      const user = userEvent.setup();
      renderFigure();
      const before = page();
      expect(before).not.toMatch(/NaN|undefined|Infinity/);
      for (const [i, box] of boxes().entries()) {
        const good = box.value;
        const label = nameOf(box, i);
        await user.clear(box);
        expect(box.value, `${label}: stays empty`).toBe("");
        expect(box, `${label}: keeps focus`).toHaveFocus();
        expect(alerts().map((el) => el.textContent), `${label}: no alert`).toEqual([]);
        expect(box.getAttribute("aria-invalid"), `${label}: aria-invalid`).not.toBe("true");
        expect(page(), `${label}: printed numbers unchanged`).toBe(before);
        act(() => box.blur());
        expect(box.value, `${label}: blur restores the last good value`).toBe(good);
        expect(alerts().map((el) => el.textContent), `${label}: no alert after blur`).toEqual([]);
        expect(page(), `${label}: figure unchanged after blur`).toBe(before);
      }
    });

    it("a typed invalid value after emptying alerts, keeps the figure, and blur restores the last good value", async () => {
      const user = userEvent.setup();
      renderFigure();
      const before = page();
      for (const [i, box] of boxes().entries()) {
        const good = box.value;
        const label = nameOf(box, i);
        await user.clear(box);
        await user.paste(invalid(box));
        expect(alerts().length, `${label}: alert for a typed invalid value`).toBeGreaterThan(0);
        expect(box.getAttribute("aria-invalid"), `${label}: aria-invalid true`).toBe("true");
        act(() => box.blur());
        expect(box.value, `${label}: blur restores the last good value`).toBe(good);
        expect(alerts().map((el) => el.textContent), `${label}: alert gone after blur`).toEqual([]);
        expect(box.getAttribute("aria-invalid"), `${label}: aria-invalid cleared`).not.toBe("true");
        expect(page(), `${label}: figure keeps the last good value`).toBe(before);
      }
    });
  });
}
