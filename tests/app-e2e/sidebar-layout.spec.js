// Sidebar as a fixed-height column: header, tree (the only scroll region), Settings footer pinned last.
// Wide sidebar, drawer, rail, reduced motion and WCAG 1.4.12 text spacing, in a real browser. Measured numbers are printed.
import { expect, test } from "@playwright/test";
import { axeViolations, openSubject, seedStorage, watchProblems } from "./helpers.js";

const ID = "u4-2-3"; // on the Important list: its unit and topic stay in the important-only tree
const WIDE = [
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 800, height: 600 },
];
const DRAWER = [
  { width: 375, height: 667 },
  { width: 320, height: 568 },
  { width: 320, height: 256 },
];
const TOLERANCE = 1; // px

// Layout box of the first element matching sel (null when absent).
const rectOf = (page, sel) =>
  page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height, width: r.width };
  }, sel);

// --topbar-h resolved by the browser (any unit), read through a probe element.
const topbarH = (page) =>
  page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.height = "var(--topbar-h)";
    document.body.append(probe);
    const h = probe.getBoundingClientRect().height;
    probe.remove();
    return h;
  });

// Tree rows (links and group buttons) whose whole box sits inside the tree's box.
const rowsFullyInTree = (page) =>
  page.evaluate(() => {
    const tree = document.querySelector(".nav-tree").getBoundingClientRect();
    const rows = [...document.querySelectorAll(".nav-tree [data-nav-key]")];
    return rows.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.top >= tree.top - 0.5 && r.bottom <= tree.bottom + 0.5;
    }).length;
  });

const noOverflow = (page) =>
  page.evaluate(() => {
    const aside = document.querySelector(".sidebar");
    const tree = document.querySelector(".nav-tree");
    return {
      doc: document.documentElement.scrollWidth - window.innerWidth,
      aside: aside ? aside.scrollWidth - aside.clientWidth : 0,
      tree: tree ? tree.scrollWidth - tree.clientWidth : 0,
    };
  });

const round = (r) => (r ? Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Math.round(v * 10) / 10])) : r);

test.describe("wide sidebar: fixed-height column", () => {
  for (const vp of WIDE) {
    test(`${vp.width}x${vp.height}: height, scroll isolation, footer, current row, overflow`, async ({ page }) => {
      const problems = watchProblems(page);
      await page.setViewportSize(vp);
      await openSubject(page, ID);
      await expect(page.locator(".nav-tree")).toBeVisible();

      const inner = await page.evaluate(() => window.innerHeight);
      const top = await topbarH(page);
      const side = await rectOf(page, "aside.sidebar");
      const tree = await rectOf(page, ".nav-tree");
      const footer = await rectOf(page, ".nav-settings");
      const cur = await rectOf(page, '.nav-tree [aria-current="page"]');
      const head = await rectOf(page, ".nav-progress");
      console.log(`[wide ${vp.width}x${vp.height}] innerHeight=${inner} topbar-h=${top} expectedSidebar=${inner - top}`);
      console.log(`[wide ${vp.width}x${vp.height}] sidebar=${round(side).height} progress=${round(head).height} tree=${round(tree).height} footer=${round(footer).height} footerTop=${round(footer).top}`);
      console.log(`[wide ${vp.width}x${vp.height}] current row top=${round(cur).top} bottom=${round(cur).bottom} treeTop=${round(tree).top} treeBottom=${round(tree).bottom}`);

      expect(Math.abs(side.height - (inner - top)), "sidebar height vs viewport minus topbar").toBeLessThanOrEqual(TOLERANCE);
      expect(cur.top).toBeGreaterThanOrEqual(tree.top - TOLERANCE);
      expect(cur.bottom).toBeLessThanOrEqual(tree.bottom + TOLERANCE);
      expect(cur.bottom, "current row above footer top").toBeLessThanOrEqual(footer.top + TOLERANCE);
      expect(tree.bottom, "tree does not run under footer").toBeLessThanOrEqual(footer.top + TOLERANCE);

      // Scroll isolation: scrolling the tree to its end must not move the page.
      await page.evaluate(() => window.scrollTo(0, 300));
      const before = await page.evaluate(() => window.scrollY);
      await page.evaluate(() => {
        const t = document.querySelector(".nav-tree");
        t.scrollTop = t.scrollHeight;
      });
      const after = await page.evaluate(() => window.scrollY);
      expect(after, "window.scrollY after tree scroll").toBe(before);
      await expect(page.locator(".nav-settings")).toBeInViewport();

      const ov = await noOverflow(page);
      console.log(`[wide ${vp.width}x${vp.height}] scrollY before=${before} after=${after} overflow doc=${ov.doc} aside=${ov.aside} tree=${ov.tree}`);
      expect(ov.doc, "document horizontal overflow").toBeLessThanOrEqual(0);
      expect(ov.aside, "sidebar horizontal overflow").toBeLessThanOrEqual(0);
      expect(ov.tree, "tree horizontal overflow").toBeLessThanOrEqual(0);
      expect(problems).toEqual([]);
    });
  }

  for (const theme of ["light", "dark"]) {
    test(`axe: zero violations in ${theme} (wide 1280x800)`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await seedStorage(page.context(), { "nlp.theme": theme });
      await openSubject(page, ID);
      expect(await page.evaluate(() => document.documentElement.dataset.theme), `theme ${theme}`).toBe(theme);
      expect(await axeViolations(page), `axe ${theme}`).toEqual([]);
    });
  }
});

test.describe("drawer: short screens", () => {
  for (const vp of DRAWER) {
    test(`${vp.width}x${vp.height}: drawer parts and rows with Important only off and on`, async ({ page }) => {
      const problems = watchProblems(page);
      await page.setViewportSize(vp);
      await openSubject(page, ID);
      await page.getByRole("button", { name: "Contents", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Contents" });
      await expect(dialog).toBeVisible();

      const parts = async (label) => {
        const r = {
          aside: await rectOf(page, "aside.sidebar"),
          close: await rectOf(page, ".nav-close"),
          progress: await rectOf(page, ".nav-progress"),
          footer: await rectOf(page, ".nav-settings"),
          tree: await rectOf(page, ".nav-tree"),
        };
        const inside = await rowsFullyInTree(page);
        const asideScroll = await page.evaluate(() => {
          const a = document.querySelector(".sidebar");
          return a.scrollHeight - a.clientHeight;
        });
        console.log(
          `[drawer ${vp.width}x${vp.height} ${label}] close=${round(r.close).height} progress=${round(r.progress).height} footer=${round(r.footer).height} tree=${round(r.tree).height} aside=${round(r.aside).height} rowsFullyInTree=${inside} asideScrollOverflow=${asideScroll}`,
        );
        expect(r.tree.bottom, `${label}: tree does not run under footer`).toBeLessThanOrEqual(r.footer.top + TOLERANCE);
        expect(r.footer.bottom, `${label}: footer within drawer`).toBeLessThanOrEqual(r.aside.bottom + TOLERANCE);
        expect(inside, `${label}: rows fully inside tree`).toBeGreaterThanOrEqual(2);
        return inside;
      };

      await parts("off");
      await dialog.getByRole("button", { name: "Important only" }).click();
      await expect(dialog.getByRole("button", { name: "Important only" })).toHaveAttribute("aria-pressed", "true");
      await expect(dialog.getByText("Showing important topics only.")).toBeVisible();
      await parts("on");

      const ov = await noOverflow(page);
      expect(ov.doc, "document horizontal overflow").toBeLessThanOrEqual(0);
      expect(ov.aside, "drawer horizontal overflow").toBeLessThanOrEqual(0);
      expect(await axeViolations(page), "axe").toEqual([]);
      expect(problems).toEqual([]);
    });
  }
});

test.describe("rail mode", () => {
  test("rail column fills the height under the top bar; units above the Settings footer; sidebar hidden; no horizontal overflow; axe clean", async ({ page }) => {
    await seedStorage(page.context(), { "nlp.rail": "rail" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await openSubject(page, ID);
    await expect(page.locator(".unit-rail")).toBeVisible();
    const inner = await page.evaluate(() => window.innerHeight);
    const top = await topbarH(page);
    // The column (.rail-wrap) is the fixed-height sticky box; the unit nav scrolls above the Settings footer.
    const column = await rectOf(page, ".rail-wrap");
    const nav = await rectOf(page, ".unit-rail");
    const footer = await rectOf(page, ".rail-settings");
    console.log(`[rail 1280x800] innerHeight=${inner} topbar-h=${top} column=${round(column).height} expected=${inner - top} nav=${round(nav).height} footerTop=${round(footer).top} navBottom=${round(nav).bottom}`);
    expect(Math.abs(column.height - (inner - top))).toBeLessThanOrEqual(TOLERANCE);
    expect(nav.bottom, "nav ends at or above the Settings footer").toBeLessThanOrEqual(footer.top + TOLERANCE);
    expect(footer.bottom, "footer ends at the column bottom").toBeLessThanOrEqual(column.bottom + TOLERANCE);
    await expect(page.locator("aside.sidebar")).toBeHidden();
    const ov = await noOverflow(page);
    expect(ov.doc, "document horizontal overflow").toBeLessThanOrEqual(0);
    expect(await axeViolations(page), "axe").toEqual([]);
  });
});

test.describe("reduced motion", () => {
  test("site switch on: same column height, footer in view, axe clean", async ({ page }) => {
    await seedStorage(page.context(), { "nlp.motion": "reduced" });
    await page.setViewportSize({ width: 1024, height: 768 });
    await openSubject(page, ID);
    expect(await page.evaluate(() => document.documentElement.dataset.motion)).toBe("reduced");
    const inner = await page.evaluate(() => window.innerHeight);
    const top = await topbarH(page);
    const side = await rectOf(page, "aside.sidebar");
    const footer = await rectOf(page, ".nav-settings");
    const cur = await rectOf(page, '.nav-tree [aria-current="page"]');
    console.log(`[reduced 1024x768] sidebar=${round(side).height} expected=${inner - top} footerTop=${round(footer).top} currentBottom=${round(cur).bottom}`);
    expect(Math.abs(side.height - (inner - top))).toBeLessThanOrEqual(TOLERANCE);
    expect(cur.bottom).toBeLessThanOrEqual(footer.top + TOLERANCE);
    await expect(page.locator(".nav-settings")).toBeInViewport();
    expect(await axeViolations(page), "axe").toEqual([]);
  });
});

test.describe("WCAG 1.4.12 text spacing", () => {
  const SPACING = `
    * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
    p { margin-bottom: 2em !important; }
  `;

  test("wide 1280x800: footer does not overlap the tree; current row still reachable", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openSubject(page, ID);
    await page.addStyleTag({ content: SPACING });
    await page.evaluate(() => document.querySelector(".nav-tree").scrollTo(0, 0));
    const tree = await rectOf(page, ".nav-tree");
    const footer = await rectOf(page, ".nav-settings");
    const side = await rectOf(page, "aside.sidebar");
    const rows = await rowsFullyInTree(page);
    console.log(`[spacing wide 1280x800] sidebar=${round(side).height} tree=${round(tree).height} footer=${round(footer).height} rowsFullyInTree=${rows}`);
    expect(tree.bottom).toBeLessThanOrEqual(footer.top + TOLERANCE);
    expect(rows).toBeGreaterThanOrEqual(1);
    expect(await axeViolations(page), "axe").toEqual([]);
  });

  test("drawer 320x256 with spacing: footer does not overlap the tree", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    await openSubject(page, ID);
    await page.getByRole("button", { name: "Contents", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Contents" })).toBeVisible();
    await page.addStyleTag({ content: SPACING });
    const tree = await rectOf(page, ".nav-tree");
    const footer = await rectOf(page, ".nav-settings");
    const aside = await rectOf(page, "aside.sidebar");
    const asideScroll = await page.evaluate(() => {
      const a = document.querySelector(".sidebar");
      return a.scrollHeight - a.clientHeight;
    });
    const rows = await rowsFullyInTree(page);
    console.log(`[spacing drawer 320x256] aside=${round(aside).height} tree=${round(tree).height} footer=${round(footer).height} rowsFullyInTree=${rows} asideScrollOverflow=${asideScroll}`);
    expect(tree.bottom).toBeLessThanOrEqual(footer.top + TOLERANCE);
    expect(rows).toBeGreaterThanOrEqual(1);
  });
});

test.describe("settings note: clipped on short screens, shown on tall ones", () => {
  const NOTE = "Showing important topics only.";
  const NOTE_SEL = ".nav-settings-note";

  // True when the element is in the accessibility tree: no aria-hidden or inert ancestor, no display:none, not visibility:hidden.
  const exposed = (page, sel) =>
    page.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return false;
      for (let n = el; n; n = n.parentElement) {
        if (n.getAttribute("aria-hidden") === "true" || n.hasAttribute("inert")) return false;
        if (getComputedStyle(n).display === "none") return false;
      }
      return getComputedStyle(el).visibility !== "hidden";
    }, sel);

  test("320x256 drawer, Important only on: note stays in the DOM and the a11y tree, box is 1px, footer keeps two tree rows", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    await openSubject(page, ID);
    await page.getByRole("button", { name: "Contents", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Contents" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Important only" }).click();
    await expect(dialog.getByRole("button", { name: "Important only" })).toHaveAttribute("aria-pressed", "true");

    const note = dialog.getByText(NOTE, { exact: true });
    await expect(note).toHaveCount(1);
    await expect(note).toBeAttached();
    expect(await exposed(page, NOTE_SEL), "note exposed to the accessibility tree").toBe(true);
    const box = await rectOf(page, NOTE_SEL);
    console.log(`[note 320x256 on] note box w=${round(box).width} h=${round(box).height} exposed=${await exposed(page, NOTE_SEL)} text=${await note.textContent()}`);
    expect(box.width, "note visually clipped to 1px wide").toBeLessThanOrEqual(1 + TOLERANCE);
    expect(box.height, "note visually clipped to 1px tall").toBeLessThanOrEqual(1 + TOLERANCE);

    const footer = await rectOf(page, ".nav-settings");
    const tree = await rectOf(page, ".nav-tree");
    const rows = await rowsFullyInTree(page);
    expect(footer.height, "footer is one row").toBeLessThanOrEqual(64);
    expect(rows, "at least two full tree rows").toBeGreaterThanOrEqual(2);
    expect(tree.bottom).toBeLessThanOrEqual(footer.top + TOLERANCE);
  });

  test("1280x800 sidebar, Important only on: note visible with a box larger than 1px", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openSubject(page, ID);
    const sidebar = page.locator("aside.sidebar");
    await expect(sidebar).toBeVisible();
    await sidebar.getByRole("button", { name: "Important only" }).click();
    await expect(sidebar.getByRole("button", { name: "Important only" })).toHaveAttribute("aria-pressed", "true");

    const note = sidebar.getByText(NOTE, { exact: true });
    await expect(note).toBeVisible();
    const box = await rectOf(page, NOTE_SEL);
    console.log(`[note 1280x800 on] note box w=${round(box).width} h=${round(box).height}`);
    expect(box.width, "note box width above 1px").toBeGreaterThan(1);
    expect(box.height, "note box height above 1px").toBeGreaterThan(1);
    expect(await exposed(page, NOTE_SEL)).toBe(true);
  });
});
