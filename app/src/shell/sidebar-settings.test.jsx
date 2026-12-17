// Settings footer of the sidebar and drawer: a named group holds the Important only switch, DOM-last after the tree.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { topicById } from "../../../js/curriculum.js";
import { isImportantTopic } from "../../../js/importance.js";
import { routes } from "../routes.jsx";

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

const IMPORTANT_TOPIC_COUNT = Object.keys(topicById).filter(isImportantTopic).length;
const ON_TEXT = `Contents and unit pages now show important topics only (${IMPORTANT_TOPIC_COUNT} topics)`;
const NOTE = "Showing important topics only.";

const reset = () => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.motion;
};
beforeEach(reset);
afterEach(() => {
  reset();
  globalThis.setMedia("(max-width: 48rem)", false);
});

const groupOf = () => screen.getByRole("group", { name: "Settings" });
const toggleIn = (scope) => within(scope).getByRole("button", { name: "Important only" });
const navOf = () => screen.getByRole("navigation", { name: "Contents" });
const liveText = () => screen.getAllByRole("status").find((el) => !el.closest("main")).textContent;

// Shared checks for both placements: group name, DOM order, switch state, note, top bar exclusion.
async function checkSettings({ scope, aside }) {
  const user = userEvent.setup();
  const group = groupOf();
  expect(scope.contains(group)).toBe(true);
  expect(aside.lastElementChild).toBe(group); // footer is DOM-last in the column
  expect(navOf().compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); // tree before group

  const toggle = toggleIn(group);
  expect(toggle).toHaveAttribute("aria-pressed", "false");
  expect(toggle).toHaveTextContent(/^Important only: off$/);
  expect(group).not.toHaveTextContent(NOTE); // note only while the mode is on
  expect(document.querySelector(".topbar")?.contains(toggle) ?? false).toBe(false);

  await user.click(toggle);
  expect(toggleIn(groupOf())).toBe(toggle);
  expect(toggle).toHaveAttribute("aria-pressed", "true");
  expect(toggle).toHaveTextContent(/^Important only: on$/);
  expect(within(groupOf()).getByText(NOTE)).toBeVisible();
  await waitFor(() => expect(liveText()).toBe(ON_TEXT));

  await user.click(toggle);
  expect(toggle).toHaveAttribute("aria-pressed", "false");
  expect(groupOf()).not.toHaveTextContent(NOTE);
}

describe("settings footer on a wide screen", () => {
  it("is a named group after the tree, holding the switch; note only while on; announces", async () => {
    renderAt("/u1-2-1");
    await screen.findByRole("navigation", { name: "Contents" });
    await checkSettings({ scope: document.querySelector("aside.sidebar"), aside: document.querySelector("aside.sidebar") });
  });

  it("the Settings label names the group, and the group is not a landmark", async () => {
    renderAt("/u1-2-1");
    await screen.findByRole("navigation", { name: "Contents" });
    const group = groupOf();
    expect(group).toHaveAccessibleName("Settings");
    expect(within(group).getByText("Settings").tagName).toBe("P");
    expect(screen.queryByRole("region", { name: "Settings" })).toBeNull();
  });
});

describe("settings footer in the drawer", () => {
  it("is a named group inside the dialog, after the tree; note only while on; announces", async () => {
    globalThis.setMedia("(max-width: 48rem)", true);
    const user = userEvent.setup();
    renderAt("/u1-2-1");
    await user.click(await screen.findByRole("button", { name: "Contents" }));
    const dialog = screen.getByRole("dialog", { name: "Contents" });
    await checkSettings({ scope: dialog, aside: dialog });
  });

  it("DOM order in the drawer is Close, tree, then the Settings group", async () => {
    globalThis.setMedia("(max-width: 48rem)", true);
    const user = userEvent.setup();
    renderAt("/u1-2-1");
    await user.click(await screen.findByRole("button", { name: "Contents" }));
    const dialog = screen.getByRole("dialog", { name: "Contents" });
    const close = within(dialog).getByRole("button", { name: "Close contents" });
    expect(close.compareDocumentPosition(navOf()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(navOf().compareDocumentPosition(groupOf()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
