// Important only switch in the narrow drawer: focus stays on it, the tree filters, the status text announces, axe clean.
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { subjectsOf, topics, unitById } from "../../js/curriculum.js";
import { isImportantSubject, isImportantTopic } from "../../js/importance.js";
import { AXE_TAGS, axeViolations, seedStorage, watchProblems } from "./helpers.js";

const ID = "u4-2-3"; // on the Important list: its topic (4.2) and unit (4) stay in the filtered tree
const IMPORTANT_TOPICS = topics.filter((t) => isImportantTopic(t.id)).map((t) => t.id); // all units: the status text counts these
const ON_TEXT = `Contents and unit pages now show important topics only (${IMPORTANT_TOPICS.length} topics)`;
const TOPIC_KEY = /^g:u\d+-\d+$/; // topic group rows in the tree: "g:u4-2"; unit rows are "g:u4"
// The tree renders topics only under open units; the current page's unit (4) is open. Count from the curriculum.
const UNIT_TOPICS = unitById.u4.topicIds;
const UNIT_IMPORTANT = UNIT_TOPICS.filter((t) => isImportantTopic(t));

test.describe("important mode in the drawer", () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test("Enter flips the switch, focus stays on it, the tree filters and the status announces", async ({ page }) => {
    const problems = watchProblems(page);
    await page.goto(`/#/${ID}`);
    await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
    await page.getByRole("button", { name: "Contents" }).click();
    const dialog = page.getByRole("dialog", { name: "Contents" });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole("button", { name: "Close contents" })).toBeFocused();

    await page.keyboard.press("Tab"); // second stop: the tree (DOM order Close, tree, switch)
    await page.keyboard.press("Tab"); // third and last stop: the switch
    const toggle = dialog.getByRole("button", { name: "Important only" });
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(toggle).toHaveText("Important only: off");

    const allKeys = () => dialog.locator('nav[aria-label="Contents"] [data-nav-key]').evaluateAll((els) => els.map((e) => e.dataset.navKey));
    const fullKeys = (await allKeys()).filter((k) => TOPIC_KEY.test(k)).map((k) => k.slice(2));
    expect(fullKeys).toEqual(UNIT_TOPICS); // mode off: every topic of unit 4 listed
    expect(UNIT_IMPORTANT.length).toBeLessThan(UNIT_TOPICS.length); // the filter has something to drop

    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(toggle).toHaveText("Important only: on");
    await expect(toggle).toBeFocused(); // the tree is re-rendered: focus must not drop to the body

    const keys = (await allKeys()).filter((k) => TOPIC_KEY.test(k)).map((k) => k.slice(2));
    expect(keys).toEqual(UNIT_IMPORTANT); // only the important topics of unit 4, in curriculum order
    await expect(dialog.getByText("Showing important topics only.")).toBeVisible();

    // Live region: the sr-only role=status, set 60 ms after the change.
    await expect(page.locator('div[role="status"].sr-only')).toHaveText(ON_TEXT);

    expect(await axeViolations(page), "axe").toEqual([]);
    expect(problems, "console / page errors").toEqual([]);
  });
});

// Count line text for a unit, computed from the curriculum and importance lists.
function countLineFor(unitId) {
  const ids = unitById[unitId].topicIds;
  const subs = subjectsOf(unitId);
  const keptTopics = ids.filter(isImportantTopic).length;
  const keptSubjects = subs.filter((s) => isImportantSubject(s.id)).length;
  return `Showing ${keptTopics} of ${ids.length} topics and ${keptSubjects} of ${subs.length} subjects (important only).`;
}

// Heading-order is a best-practice rule outside the WCAG tags: run that rule alone.
async function axeHeadingOrder(page) {
  const { violations } = await new AxeBuilder({ page }).withRules(["heading-order"]).analyze();
  return violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
}

const noSideways = (page) => page.evaluate(() => document.scrollingElement.scrollWidth <= window.innerWidth);

test.describe("important mode on unit stubs at 320px", () => {
  test.use({ viewport: { width: 320, height: 568 } });
  test.beforeEach(async ({ context }) => {
    await seedStorage(context, { "nlp.important": "important" });
  });

  for (const unitId of ["u6", "u9"]) {
    test(`${unitId}: count line fits, Enter on its button shows all topics and keeps focus on the Topics heading`, async ({ page }) => {
      const problems = watchProblems(page);
      await page.goto(`/#/${unitId}`);
      await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
      await expect(page.locator("#unit-topics")).toBeAttached();
      expect(await noSideways(page), "no horizontal scroll").toBe(true);

      await expect(page.getByText(countLineFor(unitId), { exact: true })).toBeVisible();
      const button = page.getByRole("button", { name: "Show all topics and subjects", exact: true });
      await button.scrollIntoViewIfNeeded();
      const box = await button.boundingBox();
      expect(box.height, "touch target height").toBeGreaterThanOrEqual(44);
      // Scrolled to the edge, a sub-pixel overhang is layout rounding: allow 1px.
      const SUBPIXEL = 1;
      expect(box.x).toBeGreaterThanOrEqual(-SUBPIXEL);
      expect(box.y).toBeGreaterThanOrEqual(-SUBPIXEL);
      expect(box.x + box.width).toBeLessThanOrEqual(320 + SUBPIXEL);
      expect(box.y + box.height).toBeLessThanOrEqual(568 + SUBPIXEL);

      await button.press("Enter");
      await expect(page.locator("#unit-topics")).toBeFocused();
      await expect(page.locator('div[role="status"].sr-only')).toHaveText("Contents and unit pages now show all topics");
      await expect(page.locator("#unit-topics")).toBeFocused();
      await expect(page.getByText(countLineFor(unitId), { exact: true })).toHaveCount(0);

      expect(await axeViolations(page), "axe").toEqual([]);
      expect(await axeHeadingOrder(page), "heading-order").toEqual([]);
      expect(problems, "console / page errors").toEqual([]);
    });
  }

  test("u7: no important topic shows the empty state and its Show all topics button", async ({ page }) => {
    const problems = watchProblems(page);
    await page.goto("/#/u7");
    await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
    expect(await noSideways(page), "no horizontal scroll").toBe(true);

    // The copy and the button share one <p>, so match the copy as a substring.
    await expect(page.getByText(/Important only is on, and this unit has no important topics\./)).toBeVisible();
    const button = page.getByRole("button", { name: "Show all topics", exact: true });
    await expect(button).toBeVisible();
    const box = await button.boundingBox();
    expect(box.height, "touch target height").toBeGreaterThanOrEqual(44);

    expect(await axeViolations(page), "axe").toEqual([]);
    expect(await axeHeadingOrder(page), "heading-order").toEqual([]);
    expect(problems, "console / page errors").toEqual([]);
  });
});
