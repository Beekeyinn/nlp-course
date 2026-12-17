// Viz foundation on the real pilot figures in Chromium: 2.5.1 3D view (Rotate3D), 3.1.2 loss plot (Konva2D, steps 9-12), 4.2.5 weight bars (motion).
// Covers canvas, keys, drag-announce on release, WebGL and canvas loss, canvas pixels (ink, theme flip, dot movement), forced colours, idle frames, 320px scroll box.
import { expect, test } from "@playwright/test";
import { openSubject, watchProblems } from "./helpers.js";

const THREE = "Cat, dog and car in 3-number space"; // Rotate3D root: a hosted group, not a figure
const THREE_TABLE = "Cat, dog and car as 3-number vectors";
const LOSS = "Loss after each update"; // Konva2D root (hosted group) and its plain table caption
const SEE_IT = /step by step/; // SeeIt figure: "<subject title>: step by step"
const SEE_IT_STEPS = 13; // u3-1-2 See it captions

// Dev-server requests for the heavy chunks: the scene component, and the three / fiber packages it imports (pre-bundled under deps).
const SCENE_JS = /SceneCanvas\.jsx|\/deps\/(three|@react-three)/;
const KONVA_JS = /KonvaStage\.jsx|\/deps\/(konva|react-konva)/;

const threeRoot = (page) => page.getByRole("group", { name: THREE, exact: true });
// The gate (useNear) opens once a figure is within 200px of the viewport: scroll it there before expecting the live view.
const nearThree = async (page) => threeRoot(page).scrollIntoViewIfNeeded();
const requestsTo = (page, re) => {
  const hits = [];
  page.on("request", (r) => {
    if (re.test(r.url())) hits.push(r.url());
  });
  return hits;
};
const lossRoot = (page) => page.getByRole("group", { name: LOSS, exact: true });
const seeIt = (page) => page.getByRole("figure", { name: SEE_IT });

// Step SeeIt forward with its own Next button (index 0 is the first step). Playback is never started by the page.
async function seeAt(page, index) {
  const next = seeIt(page).getByRole("button", { name: "Next" });
  for (let i = 0; i < index; i += 1) await next.click();
  await expect(seeIt(page).locator(".seeit-count")).toHaveText(`Step ${index + 1} of ${SEE_IT_STEPS}`);
}

// Counts requestAnimationFrame calls over a window of idle time (no input).
async function rafCount(page, ms) {
  return page.evaluate(async (wait) => {
    let n = 0;
    const real = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => {
      n += 1;
      return real(cb);
    };
    await new Promise((r) => setTimeout(r, wait));
    window.requestAnimationFrame = real;
    return n;
  }, ms);
}

// WebGL cannot be read back reliably (preserveDrawingBuffer is off and the loop is on demand), so the element is screenshotted.
// The PNG is decoded in the page. Background = the mean of the most common 16-level colour bucket; ink = pixels far from it.
const MIN_INK_3D = 300; // ink pixels in the 3D view (measured about 4,100 of 866 x 505 at 1280 x 720; 0 when blank)
async function inkOf(page, locator) {
  const png = await locator.screenshot();
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    const bucket = new Map();
    for (let i = 0; i < d.length; i += 4) {
      const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
      const b = bucket.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
      b.n += 1;
      b.r += d[i];
      b.g += d[i + 1];
      b.b += d[i + 2];
      bucket.set(key, b);
    }
    let top = null;
    for (const b of bucket.values()) if (!top || b.n > top.n) top = b;
    const bg = [top.r / top.n, top.g / top.n, top.b / top.n];
    let ink = 0;
    const sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) {
      const dist = Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]);
      if (dist <= 90) continue;
      ink += 1;
      sum[0] += d[i];
      sum[1] += d[i + 1];
      sum[2] += d[i + 2];
    }
    return { w: c.width, h: c.height, bg, ink, mean: ink ? sum.map((s) => s / ink) : [0, 0, 0] };
  }, png.toString("base64"));
}
const L1 = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);

// Centroid of the accent-coloured pixels on the loss plot's 2D canvas (the large dot). The colour is the --accent token.
const MIN_DOT = 40; // canvas px (measured about 127 at 1280 x 720; the radius-6 dot in a 320-unit view)
const MIN_MOVE = 5; // canvas px between update 10 and update 11 (measured about 49)
async function accentDot(page, canvas) {
  const hex = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim());
  const target = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  return canvas.evaluate((el, rgb) => {
    const { width, height } = el;
    const d = el.getContext("2d").getImageData(0, 0, width, height).data;
    let n = 0;
    let sx = 0;
    let sy = 0;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        if (d[i + 3] > 200 && Math.abs(d[i] - rgb[0]) <= 24 && Math.abs(d[i + 1] - rgb[1]) <= 24 && Math.abs(d[i + 2] - rgb[2]) <= 24) {
          n += 1;
          sx += x;
          sy += y;
        }
      }
    }
    return { n, x: n ? sx / n : null, y: n ? sy / n : null };
  }, target);
}

test.describe("2.5.1 Intuition: the 3D view of cat, dog and car", () => {
  test.beforeEach(async ({ page }) => {
    await openSubject(page, "u2-5-1", "intuition");
  });

  test("draws a WebGL canvas, and an arrow key turns the view and says so once", async ({ page }) => {
    const root = threeRoot(page);
    await expect(root).toBeVisible({ timeout: 30_000 });
    await nearThree(page);
    await expect(root.locator(".gfx-view canvas")).toHaveCount(1, { timeout: 30_000 });
    await page.getByRole("group", { name: `${THREE}, 3D view`, exact: true }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(root.locator('[aria-live="polite"]')).toHaveText(/^Turned 15 degrees; now 45 degrees right of front\.$/);
    await page.keyboard.press("Home");
    await expect(root.locator('[aria-live="polite"]')).toHaveText(/^View reset; now 30 degrees right of front, 20 degrees down from level\.$/);
  });

  test("a drag turns the view with the live region silent until release", async ({ page }) => {
    const root = threeRoot(page);
    await expect(root).toBeVisible({ timeout: 30_000 });
    await nearThree(page);
    const surface = root.locator(".gfx-view");
    await expect(surface.locator("canvas")).toHaveCount(1, { timeout: 30_000 });
    const live = root.locator('[aria-live="polite"]');
    const settled = await live.textContent();
    await surface.scrollIntoViewIfNeeded(); // mouse coordinates are the viewport's: the figure may start below the fold
    const box = await surface.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 30, y, { steps: 6 });
    await page.mouse.move(x + 60, y + 10, { steps: 6 });
    expect(await live.textContent()).toBe(settled);
    await page.mouse.up();
    await expect(live).not.toHaveText(settled);
    await expect(live).toHaveText(/^Now \d+ degrees (right|left) of front, /);
  });

  test("losing the WebGL context swaps to the flat table with a visible note, and focus moves to the note", async ({ page }) => {
    const root = threeRoot(page);
    await expect(root).toBeVisible({ timeout: 30_000 });
    await nearThree(page);
    const canvas = root.locator(".gfx-view canvas");
    await expect(canvas).toHaveCount(1, { timeout: 30_000 });
    await page.getByRole("group", { name: `${THREE}, 3D view`, exact: true }).focus(); // focus inside the figure when it is lost
    await canvas.evaluate((el) => {
      const gl = el.getContext("webgl2");
      gl.getExtension("WEBGL_lose_context").loseContext();
    });
    await expect(root.getByRole("note")).toHaveText(/The 3D view stopped working\. A flat picture of the same values is shown\./);
    await expect(root.getByRole("note")).toBeFocused();
    // Focus was inside: the focused note speaks itself, so the live region stays silent (no double say).
    await expect(root.locator('[aria-live="polite"]')).toHaveText("");
    await expect(root.getByRole("table", { name: THREE_TABLE })).toBeVisible();
    await expect(root.locator(".gfx-view canvas")).toHaveCount(0);
  });

  test("the 3D view lets a vertical swipe scroll the page and pinch-zoom the page (computed touch-action)", async ({ page }) => {
    const root = threeRoot(page);
    await expect(root).toBeVisible({ timeout: 30_000 });
    await nearThree(page);
    expect(await root.locator(".gfx-view").evaluate((el) => getComputedStyle(el).touchAction)).toBe("pan-y pinch-zoom");
  });

  test("idle: no requestAnimationFrame loop (demand frameloop)", async ({ page }) => {
    await nearThree(page);
    await expect(threeRoot(page).locator(".gfx-view canvas")).toHaveCount(1, { timeout: 30_000 });
    await page.waitForTimeout(500);
    expect(await rafCount(page, 1500)).toBeLessThanOrEqual(2);
  });

  test("the WebGL view draws ink in dark and light, and its colours change after a theme flip", async ({ page }) => {
    const root = threeRoot(page);
    await expect(root).toBeVisible({ timeout: 30_000 });
    await nearThree(page);
    const canvas = root.locator(".gfx-view canvas");
    await expect(canvas).toHaveCount(1, { timeout: 30_000 });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    // Poll: the first frame may land a little after the canvas mounts.
    await expect.poll(async () => (await inkOf(page, canvas)).ink, { timeout: 15_000 }).toBeGreaterThan(MIN_INK_3D);
    const dark = await inkOf(page, canvas);

    await page.getByRole("button", { name: /switch to light theme/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await nearThree(page);
    // The figure recolours on the flip (useTokenColours): poll until the ink mix has moved away from the dark one.
    await expect.poll(async () => L1((await inkOf(page, canvas)).mean, dark.mean), { timeout: 15_000 }).toBeGreaterThan(40);
    const light = await inkOf(page, canvas);

    expect(light.ink).toBeGreaterThan(MIN_INK_3D);
    expect(L1(light.bg, dark.bg)).toBeGreaterThan(200); // the page behind the view changed with the theme
    expect(L1(light.mean, dark.mean)).toBeGreaterThan(40); // the drawn colours changed too
  });
});

// The gate (useNear): the 3D chunk is fetched only when the figure nears the viewport, and a saved-data visitor never gets it.
test.describe("2.5.1 gate: the 3D chunk waits for the figure", () => {
  test("no scene request before the figure is near; one after it is scrolled into view", async ({ page }) => {
    const asked = requestsTo(page, SCENE_JS);
    await openSubject(page, "u2-5-1", "intuition");
    await expect(threeRoot(page)).toBeAttached();
    await page.waitForTimeout(800);
    expect(asked).toEqual([]);
    await expect(threeRoot(page).getByRole("table", { name: THREE_TABLE })).toBeAttached();
    await nearThree(page);
    await expect(threeRoot(page).locator(".gfx-view canvas")).toHaveCount(1, { timeout: 30_000 });
    expect(asked.length).toBeGreaterThan(0);
  });

  // Opening keeps the stage box (the 4:3 pending table and the live canvas share it). The controls, touch hint and View line that
  // appear under the stage are the growth: about 106 px at 1280 x 720. Recorded here so a change to it is seen.
  test("opening the gate keeps the stage box; only the controls, hint and view line under it add height", async ({ page }) => {
    await openSubject(page, "u2-5-1", "intuition");
    const root = threeRoot(page);
    await expect(root.locator(".gfx-pending")).toHaveCount(1);
    const size = () => root.evaluate((el) => ({ stage: Math.round(el.querySelector(".gfx-stage").getBoundingClientRect().height), figure: Math.round(el.getBoundingClientRect().height) }));
    const before = await size();
    await nearThree(page);
    await expect(root.locator(".gfx-view canvas")).toHaveCount(1, { timeout: 30_000 });
    const after = await size();
    expect(after.stage).toBe(before.stage);
    expect(after.figure - before.figure).toBeGreaterThan(90);
    expect(after.figure - before.figure).toBeLessThan(120);
  });

  test("a blocked scene chunk keeps the 2D sliders working and shows the boundary message above the 3D slot", async ({ page }) => {
    await page.route(/SceneCanvas\.jsx/, (route) => route.abort());
    await openSubject(page, "u2-5-1", "intuition");
    await nearThree(page);
    const alert = page.getByRole("alert").filter({ hasText: "The figure could not be drawn." });
    await expect(alert).toContainText("The figure could not be drawn.", { timeout: 30_000 });
    await expect(alert.getByRole("button", { name: "Reload the page" })).toBeVisible();
    const angle = page.getByRole("slider", { name: "Angle between A and B" });
    await angle.focus();
    await page.keyboard.press("ArrowRight");
    await expect(angle).toHaveValue("46");
    await expect(page.locator(".u251-table")).toBeVisible();
  });

  test("saved data on: the figure stays on the table, and the scene is never requested", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData: true } });
    });
    const asked = requestsTo(page, SCENE_JS);
    await openSubject(page, "u2-5-1", "intuition");
    await nearThree(page);
    await page.waitForTimeout(800);
    await expect(threeRoot(page).getByRole("table", { name: THREE_TABLE })).toBeVisible();
    await expect(threeRoot(page).locator(".gfx-view canvas")).toHaveCount(0);
    expect(asked).toEqual([]);
  });
});

test("forced colours: the 3D view drops its WebGL canvas, shows the flat table and a note", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openSubject(page, "u2-5-1", "intuition");
  const root = threeRoot(page);
  await expect(root.getByRole("table", { name: THREE_TABLE })).toBeVisible({ timeout: 30_000 });
  await expect(root.getByRole("note")).toHaveText(/High-contrast colours are on, so the 3D view is off\. A flat picture of the same values is shown\./);
  await expect(root.locator(".gfx-view canvas")).toHaveCount(0);
});

test.describe("3.1.2 See it: the loss plot after the first update", () => {
  test.beforeEach(async ({ page }) => {
    await openSubject(page, "u3-1-2", "see");
  });

  test("draws into a real 2D canvas beside the network, with its caption and the update in words", async ({ page }) => {
    await seeAt(page, 9);
    const plot = lossRoot(page);
    await expect(plot).toBeVisible({ timeout: 30_000 });
    await expect(plot.getByText("The same network and example, updated again and again. The large dot is the update just taken.")).toBeVisible();
    await expect(plot.getByRole("list", { name: "Loss after each update, values" })).toContainText("Loss after update 2");
    await expect(plot.locator(".gfx-describe")).toHaveCount(0); // no describe line: the legend carries the value
    const canvases = plot.locator("canvas");
    await expect(canvases.first()).toBeVisible({ timeout: 30_000 });
    const inked = await canvases.evaluateAll((els) =>
      els.map((el) => {
        const d = el.getContext("2d").getImageData(0, 0, el.width, el.height).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i]) n += 1;
        return n;
      }),
    );
    expect(Math.max(...inked)).toBeGreaterThan(0);
  });

  test("ArrowLeft and ArrowRight step the figure; Back and Next are aria-disabled at the ends and never lose focus", async ({ page }) => {
    const fig = seeIt(page);
    const back = fig.getByRole("button", { name: "Back" });
    const next = fig.getByRole("button", { name: "Next" });
    await expect(fig.locator(".seeit-count")).toHaveText(`Step 1 of ${SEE_IT_STEPS}`);
    await expect(back).toHaveAttribute("aria-disabled", "true");
    await next.focus();
    await page.keyboard.press("ArrowRight");
    await expect(fig.locator(".seeit-count")).toHaveText(`Step 2 of ${SEE_IT_STEPS}`);
    await page.keyboard.press("ArrowLeft");
    await expect(fig.locator(".seeit-count")).toHaveText(`Step 1 of ${SEE_IT_STEPS}`);
    await expect(back).toHaveAttribute("aria-disabled", "true");
    for (let i = 1; i < SEE_IT_STEPS; i += 1) await page.keyboard.press("ArrowRight");
    await expect(fig.locator(".seeit-count")).toHaveText(`Step ${SEE_IT_STEPS} of ${SEE_IT_STEPS}`);
    await expect(next).toHaveAttribute("aria-disabled", "true");
    expect(await next.evaluate((el) => el.disabled)).toBe(false); // aria-disabled, not disabled: focus is never lost at an end
    await next.focus();
    await expect(next).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(fig.locator(".seeit-count")).toHaveText(`Step ${SEE_IT_STEPS} of ${SEE_IT_STEPS}`);
  });

  test("the Next button moves the step and its button is 44px tall", async ({ page }) => {
    const fig = seeIt(page);
    const next = fig.getByRole("button", { name: "Next" });
    await next.click();
    await expect(fig.locator(".seeit-count")).toHaveText(`Step 2 of ${SEE_IT_STEPS}`);
    const box = await next.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(43.5);
  });

  test("idle: no requestAnimationFrame loop once the plot is drawn", async ({ page }) => {
    await seeAt(page, 9);
    await expect(lossRoot(page)).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(500);
    expect(await rafCount(page, 1500)).toBeLessThanOrEqual(2);
  });

  test("the large accent dot is drawn at step 10 and moves right at the next update", async ({ page }) => {
    await seeAt(page, 9); // Step 10 of 13
    const plot = lossRoot(page);
    await expect(plot).toBeVisible({ timeout: 30_000 });
    const canvas = plot.locator("canvas").first();
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    const before = await accentDot(page, canvas);
    expect(before.n).toBeGreaterThan(MIN_DOT);

    await seeIt(page).getByRole("button", { name: "Next" }).click();
    await expect(seeIt(page).locator(".seeit-count")).toHaveText(`Step 11 of ${SEE_IT_STEPS}`);
    // Konva repaints on its next frame after the step changes: poll for the dot's new place. Later updates sit further right.
    await expect.poll(async () => (await accentDot(page, canvas)).x - before.x, { timeout: 15_000 }).toBeGreaterThan(MIN_MOVE);
    const after = await accentDot(page, canvas);
    expect(after.n).toBeGreaterThan(MIN_DOT);
  });
});

// Konva requests follow the gate too: the loss plot's stage chunk is fetched only once the plot is near the viewport.
test("the loss plot's stage chunk is requested at steps 9 to 12 only once the plot is near", async ({ page }) => {
  const asked = requestsTo(page, KONVA_JS);
  await openSubject(page, "u3-1-2", "see");
  await seeAt(page, 8); // network only: the plot is not mounted yet
  await page.waitForTimeout(500);
  expect(asked).toEqual([]);
  await seeIt(page).getByRole("button", { name: "Next" }).click(); // index 9: the plot mounts below the network
  await expect(seeIt(page).locator(".seeit-count")).toHaveText(`Step 10 of ${SEE_IT_STEPS}`);
  await expect(lossRoot(page)).toBeAttached();
  // The gate opens once the plot is within 200px of the viewport. Whether it is there at mount depends on the layout, so the rule is checked both ways.
  const box = await lossRoot(page).boundingBox();
  const vh = page.viewportSize().height;
  const near = box.y < vh + 200 && box.y + box.height > -200;
  await page.waitForTimeout(800);
  await expect.poll(() => asked.length > 0).toBe(near);
  if (!near) {
    await expect(lossRoot(page).locator(".gfx-pending")).toHaveCount(1);
    await lossRoot(page).scrollIntoViewIfNeeded();
  }
  await expect(lossRoot(page).locator("canvas")).toHaveCount(1, { timeout: 15_000 });
  expect(asked.length).toBeGreaterThan(0);
  // The Konva figure keeps its height across the gate: 363 px at the default 1280 x 720 viewport.
  expect(await lossRoot(page).evaluate((el) => Math.round(el.getBoundingClientRect().height))).toBe(363);
});

test("the loss plot at steps 9 to 12 raises no console error or page error", async ({ page }) => {
  const problems = watchProblems(page);
  await openSubject(page, "u3-1-2", "see");
  await seeAt(page, 12);
  await expect(lossRoot(page)).toBeVisible({ timeout: 30_000 });
  expect(problems).toEqual([]);
});

test("forced colours: the loss plot drops its drawing and shows the flat table with a note", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openSubject(page, "u3-1-2", "see");
  await seeAt(page, 9);
  const plot = lossRoot(page);
  await expect(plot.getByRole("table", { name: LOSS })).toBeVisible({ timeout: 30_000 });
  await expect(plot.getByRole("note")).toHaveText(/High-contrast colours are on, so the drawing is off\. A plain version of the same values is shown\./);
  await expect(plot.locator("canvas")).toHaveCount(0);
});

// A wide plain twin scrolls inside its own box (Frame.jsx Fallback), so the page never scrolls sideways at 320px, and the box is a focus stop.
test("320px: a wide plain twin scrolls in its own box, not the page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ forcedColors: "active" });
  await openSubject(page, "u3-1-2", "see");
  await seeAt(page, 9);
  const table = lossRoot(page).getByRole("table", { name: LOSS });
  await expect(table).toBeVisible({ timeout: 30_000 });
  await table.evaluate((t) => {
    t.style.minWidth = "900px"; // wider than the 320px box: the box, not the page, must absorb it
  });
  const box = lossRoot(page).getByRole("group", { name: `${LOSS}, plain version (scrolls sideways)` });
  await expect(box).toBeVisible();
  await expect(box).toHaveAttribute("tabindex", "0");
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});

// 4.2.5 weight bars: a scaleX per bar (motion writes it as a transform). Samples the fills every frame across one Next click (step 2 to 3, where the bars appear).
test.describe("4.2.5 See it: the weight bars", () => {
  async function barsAcrossNext(page) {
    await openSubject(page, "u4-2-5", "see");
    await seeIt(page).getByRole("button", { name: "Next" }).click(); // step 2: the bars are still hidden
    await expect(seeIt(page).locator(".seeit-count")).toHaveText("Step 2 of 5");
    await page.evaluate(() => {
      window.__bars = [];
      const fills = [...document.querySelectorAll(".u425-bar-fill")];
      const scale = (f) => {
        const s = `${f.style.transform} ${f.getAttribute("transform") ?? ""} ${getComputedStyle(f).transform}`;
        const x = /scaleX\(([-\d.e]+)\)/.exec(s);
        if (x) return Number(x[1]);
        const m = /matrix\(([-\d.e]+)/.exec(s);
        return m ? Number(m[1]) : null;
      };
      const t0 = performance.now();
      const tick = () => {
        window.__bars.push(fills.map(scale));
        if (performance.now() - t0 < 900) requestAnimationFrame(tick);
      };
      tick();
    });
    await seeIt(page).getByRole("button", { name: "Next" }).click(); // step 3: the bars show
    await expect(seeIt(page).locator(".seeit-count")).toHaveText("Step 3 of 5");
    await page.waitForTimeout(950);
    const samples = await page.evaluate(() => window.__bars);
    const weights = (await page.locator(".u425-bar-weight").allTextContents()).map(Number);
    // The longest bar: its path from 0 to its weight is the one a transition would show.
    const i = weights.indexOf(Math.max(...weights));
    const xs = samples.map((s) => s[i]).filter((x) => x !== null);
    return { xs, final: xs.at(-1), want: weights[i] };
  }

  test("with motion allowed, the bars pass through intermediate widths", async ({ page }) => {
    const { xs, final, want } = await barsAcrossNext(page);
    expect(final).toBeCloseTo(want, 3);
    expect(xs.some((x) => x > 0.05 && x < final - 0.05)).toBe(true);
  });

  test("with the OS asking for reduced motion, the bars jump to their widths with no intermediate width", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { xs, final, want } = await barsAcrossNext(page);
    expect(final).toBeCloseTo(want, 3);
    expect(xs.filter((x) => x > 0.05 && x < final - 0.05)).toEqual([]);
  });
});

// 4.2.1 Blend strip: the bars sit at 0 until the Blend step (step 5 of 5), then grow to the printed weights, or jump with reduced motion.
test.describe("4.2.1 See it: the Blend strip bars", () => {
  async function blendAcrossStep(page) {
    await openSubject(page, "u4-2-1", "see");
    for (let i = 0; i < 3; i += 1) await seeIt(page).getByRole("button", { name: "Next" }).click();
    await expect(seeIt(page).locator(".seeit-count")).toHaveText("Step 4 of 5");
    await page.evaluate(() => {
      window.__blend = [];
      const fills = [...document.querySelectorAll(".u421m-fill-w")];
      const scale = (f) => {
        const s = `${f.style.transform} ${f.getAttribute("transform") ?? ""} ${getComputedStyle(f).transform}`;
        const x = /scaleX\(([-\d.e]+)\)/.exec(s);
        if (x) return Number(x[1]);
        const m = /matrix\(([-\d.e]+)/.exec(s);
        return m ? Number(m[1]) : null;
      };
      const t0 = performance.now();
      const tick = () => {
        window.__blend.push(fills.map(scale));
        if (performance.now() - t0 < 900) requestAnimationFrame(tick);
      };
      tick();
    });
    await seeIt(page).getByRole("button", { name: "Next" }).click(); // step 5: Blend
    await expect(seeIt(page).locator(".seeit-count")).toHaveText("Step 5 of 5");
    await page.waitForTimeout(950);
    const samples = await page.evaluate(() => window.__blend);
    // Token 2 is the row to watch: its weight (printed in the table) is the longest bar that is not the sum.
    const want = Number(await page.locator(".u421m-table tbody tr").nth(1).locator("td").first().textContent());
    const xs = samples.map((row) => row[1]).filter((x) => x !== null);
    return { xs, final: xs.at(-1), want };
  }

  test("with motion allowed, the Blend bars pass through intermediate widths and end at the weight", async ({ page }) => {
    const { xs, final, want } = await blendAcrossStep(page);
    expect(final).toBeCloseTo(want, 3);
    expect(xs.some((x) => x > 0.05 && x < final - 0.05)).toBe(true);
  });

  test("with the OS asking for reduced motion, the Blend bars jump to their widths with no intermediate width", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { xs, final, want } = await blendAcrossStep(page);
    expect(final).toBeCloseTo(want, 3);
    expect(xs.filter((x) => x > 0.05 && x < final - 0.05)).toEqual([]);
  });
});
