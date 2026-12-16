// Mock exam (#/focus-mock) in a real browser: setup and sheet at 320, 375 and 1280, the timer on a fake clock,
// the 18-minute slot message, time up, saved state across a reload, and the destructive confirms.
import { expect, test } from "@playwright/test";
import { axeViolations, seedStorage, watchProblems } from "./helpers.js";

const VARIANTS = [
  { name: "320 dark", width: 320, height: 700, theme: "dark" },
  { name: "375 dark", width: 375, height: 800, theme: "dark" },
  { name: "1280 dark", width: 1280, height: 800, theme: "dark" },
  { name: "1280 light", width: 1280, height: 800, theme: "light" },
];
const SLOT = "Time is up: 18 minutes used. Stop writing and check your marks.";
const NOTES = ".fp-slot";

async function openMock(page) {
  await page.goto("/#/focus-mock");
  await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
  await expect(page.locator('main [role="status"]:has-text("Loading")')).toHaveCount(0, { timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Start the mock exam" })).toBeVisible({ timeout: 30_000 });
  await page.waitForLoadState("networkidle").catch(() => {});
}
async function startMock(page, seed = "42") {
  await page.getByRole("textbox", { name: /Paper number/ }).fill(seed);
  await page.getByRole("button", { name: "Start the mock exam" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Paper in progress" })).toBeFocused();
}
const overflow = (page) => page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, iw: window.innerWidth }));
const timer = (page) => page.getByRole("timer");
async function checkPage(page, label) {
  await expect(page.locator("h1"), `${label}: one h1`).toHaveCount(1);
  for (const el of await page.locator('[role="alert"]').all()) expect((await el.textContent())?.trim(), `${label}: empty alert`).not.toBe("");
  const o = await overflow(page);
  expect(o.sw, `${label}: page scrolls sideways`).toBeLessThanOrEqual(o.iw);
  expect(await axeViolations(page), `${label}: axe`).toEqual([]);
}

for (const v of VARIANTS) {
  test(`mock exam ${v.name}: setup, sheet, slot note, dialog and review are clean`, async ({ browser }) => {
    test.setTimeout(120_000);
    const context = await browser.newContext({ viewport: { width: v.width, height: v.height } });
    await seedStorage(context, { "nlp.theme": v.theme });
    const page = await context.newPage();
    const problems = watchProblems(page);
    await page.clock.install();
    await openMock(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", v.theme);
    await checkPage(page, "setup");

    await startMock(page);
    await checkPage(page, "sheet running");
    await page.getByRole("button", { name: "Pause timer" }).click();
    await checkPage(page, "sheet paused");
    await page.getByRole("button", { name: "Resume timer" }).click();

    await page.clock.fastForward("18:05"); // one slot over
    await expect(page.locator(NOTES)).toHaveCount(1);
    await checkPage(page, "slot note");

    await page.getByRole("button", { name: "Discard attempt" }).click();
    await expect(page.getByRole("dialog", { name: "Discard this attempt?" })).toBeVisible();
    await checkPage(page, "dialog open");
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Finish and review" }).click();
    await page.getByRole("dialog", { name: "Finish the paper?" }).getByRole("button", { name: "Finish and review" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Review and mark yourself" })).toBeFocused();
    await page.evaluate(() => document.querySelectorAll("main details").forEach((d) => (d.open = true)));
    await checkPage(page, "review");
    await expect(page.getByRole("heading", { level: 3, name: "Where you lost marks" })).toBeVisible();
    expect(problems, "console / page errors").toEqual([]);
    await context.close();
  });
}

test.describe("mock exam behaviour", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the timer starts, counts down, pauses and locks the sheet, then resumes", async ({ page }) => {
    await page.clock.install();
    await openMock(page);
    await expect(page.getByRole("timer")).toHaveCount(0); // no clock before Start
    await startMock(page);
    await expect(timer(page)).toHaveText(/^(90:00|89:5\d)$/);
    await expect(timer(page)).toHaveAttribute("aria-live", "off"); // never read out per second
    await page.clock.fastForward("00:30");
    await expect(timer(page)).toHaveText(/^89:[23]\d$/);
    const answer = page.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ });
    await expect(answer).toBeEnabled();
    await page.getByRole("button", { name: "Pause timer" }).click();
    await expect(answer).toBeDisabled();
    const paused = await timer(page).textContent();
    await page.clock.fastForward("02:00");
    await expect(timer(page)).toHaveText(paused);
    await page.getByRole("button", { name: "Resume timer" }).click();
    await expect(answer).toBeEnabled();
    await page.clock.fastForward("01:00");
    await expect(timer(page)).not.toHaveText(paused);
  });

  test("the 18-minute message shows once per slot, as a note, while the sheet keeps going; 90 minutes raises one alert", async ({ page }) => {
    test.setTimeout(90_000);
    await page.clock.install();
    await openMock(page);
    await startMock(page);
    await expect(page.getByText(/Slot 1 of 5: minutes 0 to 18/)).toBeVisible();
    await expect(page.locator(NOTES)).toHaveCount(0);
    await page.clock.fastForward("18:05");
    await expect(page.locator(NOTES)).toHaveCount(1);
    await expect(page.locator(NOTES)).toContainText(SLOT);
    await expect(page.locator('main [role="alert"]')).toHaveCount(0);
    await expect(page.getByText(/Slot 2 of 5: minutes 18 to 36/)).toBeVisible();
    await expect(page.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toBeEnabled();
    await page.clock.fastForward("00:30");
    await expect(page.locator(NOTES)).toHaveCount(1); // not repeated
    await expect(page.locator(NOTES)).toContainText("Slot 1 of 5 is over");

    await page.clock.fastForward("18:00");
    await expect(page.locator(NOTES)).toContainText("Slot 2 of 5 is over");

    await page.clock.fastForward("01:00:00"); // far past the end
    const alert = page.locator('main [role="alert"]');
    await expect(alert).toHaveCount(1);
    await expect(alert).toContainText("Time is up: 90 minutes used");
    await expect(timer(page)).toHaveText("00:00");
    await expect(page.locator(NOTES)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Finish and review" })).toBeFocused();
    await expect(page.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toBeDisabled();
    await page.clock.fastForward("05:00");
    await expect(alert).toHaveCount(1); // once
  });

  test("saved state survives a reload: same paper, typed answer kept, clock paused", async ({ page }) => {
    await page.clock.install();
    await openMock(page);
    await startMock(page, "314");
    const first = await page.getByRole("heading", { level: 3, name: /^Question \d/ }).allTextContents();
    const prompts = await page.locator(".fq-prompt").allTextContents();
    await page.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ }).fill("my kept answer");
    await page.clock.fastForward("03:00");
    await page.clock.runFor(1000); // the 400 ms save
    await page.reload();
    await expect(page.locator("main h1")).toHaveText("Mock exam", { timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 2, name: "Paper in progress" })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toHaveValue("my kept answer");
    await expect(page.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toBeDisabled();
    await expect(page.getByText(/Welcome back/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Resume timer" })).toBeVisible();
    await expect(page.getByText("Paper number 314.")).toBeVisible();
    expect(await page.getByRole("heading", { level: 3, name: /^Question \d/ }).allTextContents()).toEqual(first);
    expect(await page.locator(".fq-prompt").allTextContents()).toEqual(prompts);
    const t = await timer(page).textContent();
    expect(t).toMatch(/^8[67]:/); // about 3 minutes used
  });

  test("the same paper number gives the same paper after a discard", async ({ page }) => {
    await openMock(page);
    await startMock(page, "7");
    const a = await page.locator(".fq-prompt").allTextContents();
    await page.getByRole("button", { name: "Discard attempt" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Discard attempt" }).click();
    await expect(page.getByRole("button", { name: "Start the mock exam" })).toBeVisible();
    await startMock(page, "7");
    expect(await page.locator(".fq-prompt").allTextContents()).toEqual(a);
  });

  test("Discard and Retake ask first: Cancel is focused, Tab wraps, Escape keeps the attempt, confirm clears it", async ({ page }) => {
    await openMock(page);
    await startMock(page);
    await page.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ }).fill("x");
    const discard = page.getByRole("button", { name: "Discard attempt" });
    await discard.click();
    const dialog = page.getByRole("dialog", { name: "Discard this attempt?" });
    await expect(dialog).toContainText("cannot be undone");
    await expect(dialog.getByRole("button", { name: "Keep it" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Discard attempt" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Keep it" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(discard).toBeFocused(); // back on the opener
    await expect(page.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ })).toHaveValue("x");

    await discard.click();
    await page.getByRole("dialog").getByRole("button", { name: "Discard attempt" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "The paper" })).toBeFocused();
    expect(await page.evaluate(() => localStorage.getItem("nlp.focus.paper.mock"))).toBeNull();

    // Retake from review.
    await startMock(page);
    await page.getByRole("button", { name: "Finish and review" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Finish and review" }).click();
    await page.getByRole("button", { name: "Retake this paper" }).click();
    const retake = page.getByRole("dialog", { name: "Retake this paper?" });
    await expect(retake.getByRole("button", { name: "Keep it" })).toBeFocused();
    await retake.getByRole("button", { name: "Retake paper" }).click();
    await expect(page.getByRole("button", { name: "Start the mock exam" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("nlp.focus.paper.mock"))).toBeNull();
  });

  test("a bad paper number is refused in words; the old address lands here; the overview links to it", async ({ page }) => {
    await openMock(page);
    await page.getByRole("textbox", { name: /Paper number/ }).fill("12x");
    await page.getByRole("button", { name: "Start the mock exam" }).click();
    await expect(page.locator('main [role="alert"]')).toHaveCount(1);
    await expect(page.locator('main [role="alert"]')).toContainText("whole digits");
    await expect(page.getByRole("timer")).toHaveCount(0);

    await page.goto("/#/mock-exam");
    await expect(page).toHaveURL(/#\/focus-mock$/);
    await expect(page.locator("main h1")).toHaveText("Mock exam", { timeout: 30_000 });

    await page.goto("/#/focus");
    await page.getByRole("link", { name: "Take a mock exam" }).click();
    await expect(page).toHaveURL(/#\/focus-mock$/);
    await expect(page.locator("main h1")).toHaveText("Mock exam");
  });

  test("works with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openMock(page);
    await startMock(page);
    await expect(timer(page)).toBeVisible();
    expect(await axeViolations(page), "axe").toEqual([]);
  });
});
