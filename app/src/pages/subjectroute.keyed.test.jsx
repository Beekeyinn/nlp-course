// SubjectRoute with a fake registry for two real migrated ids, so a move from one id to the other can be seen.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { pageById } from "../../../js/curriculum.js";

vi.mock("../subjects/registry.js", async () => {
  const { checkCompute, checkQuestions, checkValues } = await import("../test/fixtures/check.js");
  const make = (id) => ({
    load: async () => ({
      subject: { id, title: `Subject ${id}`, theory: [{ label: "L", points: ["P."] }], check: checkQuestions },
      bind: () => ({ values: checkValues, compute: checkCompute }),
    }),
    figures: {},
  });
  return { registry: { "u1-1-1": make("u1-1-1"), "u1-1-2": make("u1-1-2") } };
});

const { SubjectRoute } = await import("./SubjectRoute.jsx");

describe("SubjectRoute moves between migrated ids", () => {
  it("answers given on one subject do not show on the next (the view is keyed by id)", async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter([{ path: "/:pageId/:section?", element: <SubjectRoute /> }], { initialEntries: ["/u1-1-1"] });
    render(<RouterProvider router={router} />);
    await screen.findByRole("heading", { level: 1, name: pageById["u1-1-1"].title });

    // The fallback h1 has the same text: the questions only exist once the page chunk and the subject have loaded.
    // Check sits in the Understand tab, which mounts on first visit.
    await user.click(await screen.findByRole("tab", { name: "Understand" }));
    const groupA = within(await screen.findByRole("group", { name: "Question 1 of 5" }));
    await user.click(groupA.getAllByRole("radio")[2]);
    await user.click(groupA.getByRole("button", { name: "Check answer" }));
    expect(document.querySelector(".check-verdict")).not.toBeNull();

    await router.navigate("/u1-1-2");
    await screen.findByRole("heading", { level: 1, name: pageById["u1-1-2"].title });
    // The new subject opens on Learn; Check is one tab away.
    await user.click(await screen.findByRole("tab", { name: "Understand" }));
    await waitFor(() => expect(screen.getByRole("group", { name: "Question 1 of 5" })).toBeInTheDocument());
    expect(document.querySelector(".check-verdict")).toBeNull();
    expect(within(screen.getByRole("group", { name: "Question 1 of 5" })).getAllByRole("radio").some((r) => r.checked)).toBe(false);
  });
});
