// Real Chrome: the polite live text must stay put from mousedown to mouseup on a slider, and speak once after.
// jsdom cannot show this: Chrome moves the slider thumb on press, then moves focus (blurring the other control).
import { expect, test } from "@playwright/test";

const FIGURES = ["u2-4-1", "u2-4-3", "u2-5-1", "u3-1-1", "u3-3-2", "u4-1-1", "u4-4-3"];
const PAUSE = 900; // past any debounce: a held-back announcement would have fired by now

const figureOf = (page) => page.locator('[role="group"]:has(input[type="range"])').first();
const liveOf = (figure) => figure.locator('[aria-live="polite"]').first();

// Press point on the slider far from its thumb, so the press itself moves the value.
async function pressPoint(slider) {
  const box = await slider.boundingBox();
  const frac = await slider.evaluate((el) => (Number(el.value) - Number(el.min)) / (Number(el.max) - Number(el.min)));
  const x = box.x + box.width * (frac > 0.5 ? 0.06 : 0.94);
  return { x, y: box.y + box.height / 2 };
}

for (const id of FIGURES) {
  test(`${id}: live text is silent from mousedown to mouseup, then speaks once`, async ({ page }) => {
    await page.goto(`/#/${id}`);
    // The slider figure is the Intuition figure, in the Understand tab: a bare route opens Learn, so select it first.
    await page.getByRole("tab", { name: "Understand" }).click();
    const figure = figureOf(page);
    await expect(figure).toBeVisible({ timeout: 30_000 });
    const live = liveOf(figure);
    const ranges = figure.locator('input[type="range"]');
    const twoRanges = (await ranges.count()) > 1;
    const a = twoRanges ? ranges.nth(0) : figure.locator('input[type="number"]').first();
    const b = twoRanges ? ranges.nth(1) : ranges.nth(0);

    // Keyboard change on A speaks at once.
    const first = await live.textContent();
    await a.focus();
    const atMax = await a.evaluate((el) => Number(el.value) >= Number(el.max));
    await page.keyboard.press(twoRanges ? (atMax ? "ArrowLeft" : "ArrowRight") : atMax ? "ArrowDown" : "ArrowUp");
    await expect.poll(() => live.textContent(), { timeout: 3_000 }).not.toBe(first);
    await page.waitForTimeout(PAUSE);
    const settled = await live.textContent();

    // Press on B: its value moves on the press, A blurs, B takes focus.
    const valueBefore = await b.inputValue();
    const at = await pressPoint(b);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await expect(b).not.toHaveValue(valueBefore); // the press really moved the thumb
    await expect(b).toBeFocused();
    expect(await live.textContent()).toBe(settled);
    await page.waitForTimeout(PAUSE);
    expect(await live.textContent()).toBe(settled);

    // Drag along the slider: still silent.
    const box = await b.boundingBox();
    await page.mouse.move(box.x + box.width * 0.5, at.y, { steps: 8 });
    await page.waitForTimeout(PAUSE);
    expect(await live.textContent()).toBe(settled);

    // Release: one announcement with the final state.
    await page.mouse.up();
    await expect.poll(() => live.textContent(), { timeout: 3_000 }).not.toBe(settled);
    const final = await live.textContent();
    await page.waitForTimeout(PAUSE);
    expect(await live.textContent()).toBe(final);

    // Keyboard change on B after the release speaks at once.
    await page.keyboard.press("Home");
    await expect.poll(() => live.textContent(), { timeout: 3_000 }).not.toBe(final);
  });
}
