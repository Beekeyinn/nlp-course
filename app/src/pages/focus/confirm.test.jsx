// The confirm dialog of the paper page: cancel gets focus, Escape and the buttons answer, focus goes back to the opener.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { useConfirm } from "./ConfirmDialog.jsx";

function Host() {
  const [ask, dialog] = useConfirm();
  const [result, setResult] = useState("none");
  return (
    <>
      <button type="button" onClick={async () => setResult((await ask({ title: "Discard it?", body: "This cannot be undone.", confirm: "Discard", cancel: "Keep it", danger: true })) ? "yes" : "no")}>
        Open
      </button>
      <output>{result}</output>
      {dialog}
    </>
  );
}

describe("useConfirm", () => {
  it("names the dialog, focuses Cancel, and Escape answers no and returns focus to the opener", async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole("button", { name: "Open" }));
    const dialog = screen.getByRole("dialog", { name: "Discard it?" });
    expect(dialog).toHaveAccessibleDescription("This cannot be undone.");
    expect(screen.getByRole("button", { name: "Keep it" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(await screen.findByText("no")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Open" })).toHaveFocus();
  });

  it("Tab wraps inside the dialog and the confirm button answers yes", async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.tab();
    expect(screen.getByRole("button", { name: "Discard" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Keep it" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Discard" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Discard" }));
    expect(await screen.findByText("yes")).toBeInTheDocument();
  });
});
