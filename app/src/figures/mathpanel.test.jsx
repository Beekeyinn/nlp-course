import { StrictMode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MathPanel } from "./MathPanel.jsx";

const show = () => HTMLDialogElement.prototype.showModal;
const hide = () => HTMLDialogElement.prototype.close;

// Keep the native stubs from setup.js; only reset their call history between tests.
beforeEach(() => {
  show().mockClear();
  hide().mockClear();
});

function panel(props = {}) {
  const onClose = vi.fn();
  const utils = render(
    <MathPanel open title="Scores" onClose={onClose} {...props}>
      <p>Body text</p>
    </MathPanel>,
  );
  return { onClose, ...utils };
}

describe("MathPanel opening", () => {
  it("calls showModal when open becomes true and focuses Close", () => {
    panel();
    expect(show()).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  });

  it("is named by its h2 title through aria-labelledby", () => {
    panel();
    const dlg = screen.getByRole("dialog", { name: "Scores" });
    expect(dlg.getAttribute("aria-labelledby")).toBe(screen.getByRole("heading", { level: 2, name: "Scores" }).id);
    expect(dlg).toHaveAttribute("open");
  });

  it("has no heading and no aria-labelledby while closed, and gains both when it opens", () => {
    const { rerender, onClose } = panel({ open: false });
    expect(document.querySelectorAll("h2")).toHaveLength(0);
    expect(document.querySelector("dialog")).not.toHaveAttribute("aria-labelledby");
    rerender(
      <MathPanel open title="Scores" onClose={onClose}>
        <p>Body text</p>
      </MathPanel>,
    );
    expect(document.querySelectorAll("h2")).toHaveLength(1);
    expect(screen.getByRole("dialog", { name: "Scores" })).toBeInTheDocument();
    rerender(
      <MathPanel open={false} title="Scores" onClose={onClose}>
        <p>Body text</p>
      </MathPanel>,
    );
    expect(document.querySelectorAll("h2")).toHaveLength(0);
    expect(document.querySelector("dialog")).not.toHaveAttribute("aria-labelledby");
  });

  it("never renders an empty heading, even when opened with no title", () => {
    panel({ title: "" });
    expect([...document.querySelectorAll("h2")].filter((h) => !h.textContent.trim())).toHaveLength(0);
    expect(document.querySelector("dialog")).not.toHaveAttribute("aria-labelledby");
  });

  it("renders the children only while open", () => {
    const { rerender, onClose } = panel({ open: false });
    expect(screen.queryByText("Body text")).toBeNull();
    expect(show()).not.toHaveBeenCalled();
    rerender(
      <MathPanel open title="Scores" onClose={onClose}>
        <p>Body text</p>
      </MathPanel>,
    );
    expect(screen.getByText("Body text")).toBeInTheDocument();
    expect(show()).toHaveBeenCalledTimes(1);
  });

  it("closes the native dialog and drops the children when open becomes false", () => {
    const { rerender, onClose } = panel();
    rerender(
      <MathPanel open={false} title="Scores" onClose={onClose}>
        <p>Body text</p>
      </MathPanel>,
    );
    expect(hide()).toHaveBeenCalled();
    expect(screen.queryByText("Body text")).toBeNull();
    expect(screen.getByRole("dialog", { hidden: true })).not.toHaveAttribute("open");
  });
});

describe("MathPanel without showModal (fallback)", () => {
  let savedShow;
  let savedClose;
  beforeEach(() => {
    savedShow = HTMLDialogElement.prototype.showModal;
    savedClose = HTMLDialogElement.prototype.close;
    delete HTMLDialogElement.prototype.showModal;
    delete HTMLDialogElement.prototype.close;
  });
  afterEach(() => {
    HTMLDialogElement.prototype.showModal = savedShow;
    HTMLDialogElement.prototype.close = savedClose;
  });

  it("sets and removes the open attribute instead", () => {
    const { rerender, onClose } = panel();
    const dlg = screen.getByRole("dialog", { name: "Scores" });
    expect(dlg).toHaveAttribute("open");
    rerender(
      <MathPanel open={false} title="Scores" onClose={onClose}>
        <p>Body text</p>
      </MathPanel>,
    );
    expect(dlg).not.toHaveAttribute("open");
    expect(savedShow).not.toHaveBeenCalled();
  });
});

describe("MathPanel closing", () => {
  it("Close button calls onClose", async () => {
    const user = userEvent.setup();
    const { onClose } = panel();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("a press and release on the dialog element (backdrop) calls onClose", () => {
    const { onClose } = panel();
    const dlg = screen.getByRole("dialog", { name: "Scores" });
    fireEvent.pointerDown(dlg);
    fireEvent.click(dlg);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("a click on the dialog element with no press first does not close (keyboard reopen race)", () => {
    const { onClose } = panel();
    fireEvent.click(screen.getByRole("dialog", { name: "Scores" }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("a press inside the body followed by a click on the dialog does not close", () => {
    const { onClose } = panel();
    fireEvent.pointerDown(screen.getByText("Body text"));
    fireEvent.click(screen.getByRole("dialog", { name: "Scores" }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("after a backdrop close and a reopen, a lone click on the dialog does not close", () => {
    const { rerender, onClose } = panel();
    const dlg = () => screen.getByRole("dialog", { name: "Scores" });
    fireEvent.pointerDown(dlg());
    fireEvent.click(dlg());
    expect(onClose).toHaveBeenCalledTimes(1);
    // The parent applies the close, then reopens from the keyboard.
    rerender(
      <MathPanel open={false} title="Scores" onClose={onClose}>
        <p>Body text</p>
      </MathPanel>,
    );
    rerender(
      <MathPanel open title="Scores" onClose={onClose}>
        <p>Body text</p>
      </MathPanel>,
    );
    fireEvent.click(dlg());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("a press on the dialog then a click inside the body does not close, and clears the press", () => {
    const { onClose } = panel();
    const dlg = screen.getByRole("dialog", { name: "Scores" });
    fireEvent.pointerDown(dlg);
    fireEvent.click(screen.getByText("Body text"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(dlg);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("the Close button closes exactly once and is not doubled by the backdrop rule", () => {
    const { onClose } = panel();
    const close = screen.getByRole("button", { name: "Close" });
    fireEvent.pointerDown(close);
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("a click inside the body does not close", async () => {
    const user = userEvent.setup();
    const { onClose } = panel();
    await user.click(screen.getByText("Body text"));
    await user.click(screen.getByRole("heading", { name: "Scores" }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("a cancel event (Escape in browsers) calls onClose and prevents the native close", () => {
    const { onClose } = panel();
    const cancel = new Event("cancel", { cancelable: true });
    const notPrevented = fireEvent(screen.getByRole("dialog", { name: "Scores" }), cancel);
    expect(notPrevented).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("a bare cancel event (no cancelable flag) calls onClose exactly once", () => {
    const { onClose } = panel();
    fireEvent(screen.getByRole("dialog", { name: "Scores" }), new Event("cancel"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("an Escape keydown calls onClose once", async () => {
    const user = userEvent.setup();
    const { onClose } = panel();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Escape keydown on the dialog is defaultPrevented; a browser then skips cancel, so onClose runs once", () => {
    const { onClose } = panel();
    const dlg = screen.getByRole("dialog", { name: "Scores" });
    const notPrevented = fireEvent.keyDown(dlg, { key: "Escape" });
    expect(notPrevented).toBe(false);
    // Browser default action: Escape fires cancel only when the keydown was not prevented.
    if (notPrevented) fireEvent(dlg, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("a native close after the element is really closed, with open still true, calls onClose once", () => {
    const { onClose } = panel();
    const dlg = screen.getByRole("dialog", { name: "Scores" });
    // The user agent closed it (Escape-like path that skipped cancel); the prop has not flipped yet.
    dlg.removeAttribute("open");
    fireEvent(dlg, new Event("close"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("a native close dispatched while the element is still open does not call onClose", () => {
    const { onClose } = panel();
    const dlg = screen.getByRole("dialog", { name: "Scores" });
    expect(dlg.open).toBe(true);
    fireEvent(dlg, new Event("close"));
    expect(onClose).not.toHaveBeenCalled();
    expect(dlg).toHaveAttribute("open");
  });

  it("a stale native close after a backdrop close and keyboard reopen does not close the reopened panel", () => {
    const { rerender, onClose } = panel();
    const dlg = () => screen.getByRole("dialog", { name: "Scores" });
    fireEvent.pointerDown(dlg());
    fireEvent.click(dlg());
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(
      <MathPanel open={false} title="Scores" onClose={onClose}>
        <p>Body text</p>
      </MathPanel>,
    );
    rerender(
      <MathPanel open title="Scores" onClose={onClose}>
        <p>Body text</p>
      </MathPanel>,
    );
    // The close event from the first close arrives late, after the element is open again.
    fireEvent(dlg(), new Event("close"));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dlg()).toHaveAttribute("open");
    expect(screen.getByText("Body text")).toBeInTheDocument();
  });
});

describe("MathPanel focus trap", () => {
  it("with only Close tabbable, Tab and Shift+Tab keep focus on Close and never reach body", async () => {
    const user = userEvent.setup();
    panel();
    const close = screen.getByRole("button", { name: "Close" });
    expect(fireEvent.keyDown(close, { key: "Tab" })).toBe(false); // false = defaultPrevented
    expect(document.activeElement).toBe(close);
    expect(fireEvent.keyDown(close, { key: "Tab", shiftKey: true })).toBe(false);
    expect(document.activeElement).toBe(close);
    for (let k = 0; k < 6; k += 1) {
      await user.tab();
      expect(document.activeElement).toBe(close);
      await user.tab({ shift: true });
      expect(document.activeElement).toBe(close);
    }
    expect(document.activeElement).not.toBe(document.body);
  });

  it("with a second tabbable, Tab on the last wraps to the first and Shift+Tab on the first wraps to the last", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <MathPanel open title="Scores" onClose={onClose}>
        <button type="button">Extra</button>
      </MathPanel>,
    );
    const close = screen.getByRole("button", { name: "Close" });
    const extra = screen.getByRole("button", { name: "Extra" });
    extra.focus();
    expect(fireEvent.keyDown(extra, { key: "Tab" })).toBe(false);
    expect(document.activeElement).toBe(close);
    expect(fireEvent.keyDown(close, { key: "Tab", shiftKey: true })).toBe(false);
    expect(document.activeElement).toBe(extra);
  });

  it("wraps through a full cycle with user-event Tab presses, never leaving the dialog", async () => {
    const user = userEvent.setup();
    render(
      <MathPanel open title="Scores" onClose={vi.fn()}>
        <button type="button">Extra</button>
      </MathPanel>,
    );
    const dlg = screen.getByRole("dialog", { name: "Scores" });
    const seen = [];
    for (let k = 0; k < 12; k += 1) {
      await user.tab();
      seen.push(document.activeElement.textContent);
      expect(dlg.contains(document.activeElement)).toBe(true);
    }
    expect(seen.slice(0, 4)).toEqual(["Extra", "Close", "Extra", "Close"]);
    for (let k = 0; k < 12; k += 1) {
      await user.tab({ shift: true });
      expect(dlg.contains(document.activeElement)).toBe(true);
    }
  });

  it("Escape still closes while the trap is active", async () => {
    const user = userEvent.setup();
    const { onClose } = panel();
    await user.keyboard("{Tab}{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("MathPanel under StrictMode", () => {
  it("mounts open without a throw: StrictMode runs the open effect twice", () => {
    expect(() =>
      render(
        <StrictMode>
          <MathPanel open title="Scores" onClose={vi.fn()}>
            <p>Body text</p>
          </MathPanel>
        </StrictMode>,
      ),
    ).not.toThrow();
    expect(screen.getByRole("dialog", { name: "Scores" })).toHaveAttribute("open");
  });

  it("does not call showModal on a dialog that is still open when the effect re-runs", () => {
    // Cleanup normally closes first. Here close() is a no-op, so the re-run finds the dialog still open.
    const realClose = HTMLDialogElement.prototype.close;
    HTMLDialogElement.prototype.close = vi.fn(function keepOpen() {});
    try {
      expect(() =>
        render(
          <StrictMode>
            <MathPanel open title="Scores" onClose={vi.fn()}>
              <p>Body text</p>
            </MathPanel>
          </StrictMode>,
        ),
      ).not.toThrow();
      expect(screen.getByRole("dialog", { name: "Scores" })).toHaveAttribute("open");
    } finally {
      HTMLDialogElement.prototype.close = realClose;
    }
  });
});
