// Dynamic inputs: changing each visible input[data-live]/select[data-live] must change at least one [data-output].
import { expect, test } from "@playwright/test";
import { listModules } from "../lib/modules.js";
import { openModule } from "../lib/e2e.js";

// Runs in page: nudge the control, fire input+change, return its CSS path (for the report).
function nudge(el, alt = false) {
  const pathOf = (n) => {
    const out = [];
    for (; n && n.nodeType === 1 && n !== document.body; n = n.parentElement) {
      if (n.id) {
        out.unshift(`#${n.id}`);
        break;
      }
      const sibs = n.parentElement ? [...n.parentElement.children].filter((c) => c.tagName === n.tagName) : [n];
      out.unshift(n.tagName.toLowerCase() + (sibs.length > 1 ? `:nth-of-type(${sibs.indexOf(n) + 1})` : ""));
    }
    return out.join(" > ");
  };
  const sel = pathOf(el);
  if (el.tagName === "SELECT") {
    el.selectedIndex = (el.selectedIndex + 1) % el.options.length;
  } else if (el.type === "checkbox") {
    el.checked = !el.checked;
  } else if (el.type === "radio") {
    el.checked = true;
  } else if (el.type === "number" || el.type === "range") {
    const step = Number(el.step) > 0 ? Number(el.step) : 1; // step="any" -> 1
    const dec = (String(step).split(".")[1] ?? "").length;
    const cur = Number(el.value) || 0;
    const max = el.max === "" ? Infinity : Number(el.max);
    const up = cur + step;
    el.value = (up <= max ? up : cur - step).toFixed(dec);
  } else {
    el.value = alt === "repeat" ? `${el.value} ${el.value.trim().split(/\s+/)[0]}` : alt ? `${el.value} zq` : `${el.value}1`; // text: append char; alt: new token; repeat: re-append first token (count-based metrics)
  }
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  return sel;
}

// Runs in page: put control back to its pre-nudge value so later inputs see default state.
function restore(el, prev) {
  if (el.type === "checkbox" || el.type === "radio") el.checked = prev.checked;
  else el.value = prev.value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

// Runs in page: open closed <details> ancestors only, so the control becomes visible.
function openClosedDetails(el) {
  for (let d = el.closest("details:not([open])"); d; d = el.closest("details:not([open])")) d.open = true;
}

// Runs in page: the region an input must affect: its [data-visual], else its [data-section], else the module root.
// Scoping keeps a control from passing because an unrelated output elsewhere in the module happened to change.
function scopeOf(el, root) {
  return el.closest("[data-visual]") ?? el.closest("[data-section]") ?? root;
}

const built = listModules().filter((m) => m.built);
const skipped = listModules().filter((m) => !m.built);

for (const m of skipped) test.skip(`${m.id}: SKIPPED, ${m.skip}`, async () => {});

for (const m of built) {
  test(`${m.id}: live inputs change outputs`, async ({ page }) => {
    test.setTimeout(240_000); // many inputs x nudge+restore
    await openModule(page, m.id);
    const root = `#module-${m.id}`;
    const n = await page.locator(`${root} input[data-live], ${root} select[data-live]`).count();
    expect(n, `${m.id}: no input[data-live] or select[data-live] found`).toBeGreaterThan(0);
    test.setTimeout(Math.max(120_000, 30_000 + n * 1_000)); // budget scales with input count

    // whole check per input runs in page: one round trip instead of ~15 (149-input pages timed out)
    const results = await page.evaluate(
      async ({ rootSel, nudgeSrc, restoreSrc, openSrc, scopeSrc }) => {
        const nudgeFn = eval(`(${nudgeSrc})`);
        const restoreFn = eval(`(${restoreSrc})`);
        const openFn = eval(`(${openSrc})`);
        const scopeFn = eval(`(${scopeSrc})`);
        const root = document.querySelector(rootSel);
        const same = (a, b) => a.length === b.length && a.every((t, k) => t === b[k]);
        const settle = () => new Promise((r) => setTimeout(r, 50));
        const out = [];
        for (const el of [...root.querySelectorAll("input[data-live], select[data-live]")]) {
          const html = el.outerHTML.slice(0, 160).trim();
          if (el.disabled || el.getAttribute("aria-disabled") === "true") { out.push({ kind: "skipped", html }); continue; }
          openFn(el);
          el.scrollIntoView({ block: "center" });
          if (!el.checkVisibility({ visibilityProperty: true })) { out.push({ kind: "not visible", html }); continue; }
          const scope = scopeFn(el, root);
          const where = el.closest("[data-visual]")?.dataset.visual ?? el.closest("[data-section]")?.dataset.section ?? "root";
          const read = () => [...scope.querySelectorAll("[data-output]")].map((o) => o.textContent);
          const prev = { value: el.value, checked: el.checked };
          const before = read();
          const sel = nudgeFn(el);
          await settle();
          let changed = !same(before, read());
          // text fallback: appending a char may keep counts equal; retry new token, then repeated token
          if (!changed && (el.tagName === "TEXTAREA" || el.type === "text")) {
            for (const alt of [true, "repeat"]) {
              restoreFn(el, prev);
              nudgeFn(el, alt);
              await settle();
              if (!same(before, read())) { changed = true; break; }
            }
          }
          restoreFn(el, prev);
          await new Promise((r) => setTimeout(r, 20));
          out.push({ kind: "checked", sel, changed, where, outputs: before.length });
        }
        return out;
      },
      {
        rootSel: root,
        nudgeSrc: nudge.toString(),
        restoreSrc: restore.toString(),
        openSrc: openClosedDetails.toString(),
        scopeSrc: scopeOf.toString(),
      },
    );
    const checked = results.filter((r) => r.kind === "checked");
    for (const r of results) {
      if (r.kind !== "checked") test.info().annotations.push({ type: r.kind, description: `${m.id}: ${r.html}` });
    }
    expect(checked.length, `${m.id}: no live input was exercised (all skipped or hidden)`).toBeGreaterThanOrEqual(1);
    for (const r of checked) {
      if (r.outputs === 0) {
        expect.soft(r.outputs, `${m.id}: input ${r.sel} has no [data-output] in its ${r.where} scope to observe`).toBeGreaterThan(0);
        continue;
      }
      expect.soft(r.changed, `${m.id}: input ${r.sel} changed no [data-output] in its ${r.where} scope`).toBe(true);
    }
  });
}

// Subject pages: the editable input of a data-flow part changes the figure's numbers and text (captions and values).
const DATAFLOW_EDITS = [
  { id: "u1-1-2", text: "Cats were running quickly." },
  { id: "u1-2-2", text: "low*5 lower*2 newest*6 widest*4" },
];

for (const c of DATAFLOW_EDITS) {
  test(`${c.id}: editing the data-flow input changes the figure's numbers and text`, async ({ page }) => {
    await openModule(page, c.id);
    const fig = page.locator(`#module-${c.id} [data-section="dataflow"]`);
    const field = fig.locator('input[type="text"]').first();
    await expect(field, `${c.id}: no text input in the data-flow figure`).toBeVisible();

    const read = () => fig.evaluate((sec) => [...sec.querySelectorAll("[data-df-caption], [data-output]")].map((e) => e.textContent.trim()).join("\n"));
    const before = await read();
    expect(before.length, `${c.id}: data-flow figure shows no text`).toBeGreaterThan(0);

    await field.fill(c.text);
    await expect.poll(read, { message: `${c.id}: figure text did not change after editing the input` }).not.toBe(before);
  });
}
