import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { THEMES } from "../../app/src/styles/tokens.js";
import { contrastRatio, deltaE2000, deltaE2000Lab } from "../../app/src/styles/color.js";

const css = readFileSync(new URL("../../app/src/styles/tokens.css", import.meta.url), "utf8");

test("contrastRatio known answers", () => {
  assert.ok(Math.abs(contrastRatio("#000000", "#ffffff") - 21) < 1e-9);
  assert.ok(Math.abs(contrastRatio("#777777", "#ffffff") - 4.48) < 0.01);
  assert.equal(contrastRatio("#123456", "#123456"), 1);
  assert.ok(Math.abs(contrastRatio("#000", "#fff") - 21) < 1e-9);
  assert.equal(contrastRatio("#abc", "#aabbcc"), 1);
});

test("deltaE2000 Sharma, Wu & Dalal (2005) pairs (hue wrap, C'=0 branch)", () => {
  const pairs = [
    [[50, 0, 0], [50, -1, 2], 2.3669],
    [[50, 2.49, -0.001], [50, -2.49, 0.0011], 7.2195],
    [[50, -0.001, 2.49], [50, 0.0011, -2.49], 4.7461],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
    [[50, 2.5, 0], [56, -27, -3], 31.9030],
  ];
  for (const [a, b, want] of pairs) {
    const got = deltaE2000Lab(a, b);
    assert.ok(Math.abs(got - want) < 1e-4, `${a} vs ${b}: ${got} != ${want}`);
  }
});

test("deltaE2000 known answers", () => {
  assert.equal(deltaE2000("#5fb0ff", "#5fb0ff"), 0);
  const d = deltaE2000Lab([50, 2.6772, -79.7751], [50, 0, -82.7485]);
  assert.ok(Math.abs(d - 2.0425) < 1e-4, String(d));
  const d2 = deltaE2000Lab([50, 3.1571, -77.2803], [50, 0, -82.7485]);
  assert.ok(Math.abs(d2 - 2.8615) < 1e-4, String(d2));
  assert.ok(Math.abs(deltaE2000("#0b64b8", "#ffa24d") - deltaE2000("#ffa24d", "#0b64b8")) < 1e-9);
  assert.ok(deltaE2000("#000000", "#ffffff") > 90);
});

const CORE = ["c-q", "c-k", "c-v", "c-w", "ink"];
const SURFACES = ["bg", "surface", "surface-2"];
// R90 palette. Fixed = every colour a new hue must stay apart from. Gate ends and --accent included.
const FIXED = ["c-q", "c-k", "c-v", "c-w", "c-gate-lo", "c-gate-hi", "c-pitfall", "c-ok", "c-bad", "accent"];
const FAMILY = ["fam-classical", "fam-neural", "fam-llm", "fam-apps", "fam-responsible"];
const FILETYPE = ["ft-pdf", "ft-slides", "ft-doc", "ft-image"];
const NEW_HUES = ["c-imp", "c-note", ...FAMILY];
// Dark meets 20. Light cannot: every 3:1 shape colour in the light window sits near an existing hue (DESIGN A.7).
const FLOOR = { dark: 20, light: 17 };
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// Same sRGB-space blend as color-mix(in srgb, over N%, base).
const blend = (base, over, n) =>
  "#" + hexRgb(base).map((c, i) => Math.round(c * (1 - n) + hexRgb(over)[i] * n).toString(16).padStart(2, "0")).join("");

for (const [name, t] of Object.entries(THEMES)) {
  test(`${name}: text contrast`, () => {
    for (const s of ["bg", "surface", "surface-2"]) assert.ok(contrastRatio(t.ink, t[s]) >= 4.5, `ink on ${s}`);
    for (const s of ["bg", "surface"]) assert.ok(contrastRatio(t["ink-muted"], t[s]) >= 4.5, `ink-muted on ${s}`);
    assert.ok(contrastRatio(t["on-accent"], t.accent) >= 4.5, "on-accent on accent");
  });
  test(`${name}: graphical objects on surface`, () => {
    for (const c of [...CORE, "c-pitfall", "c-note", "c-ok", "c-bad"])
      assert.ok(contrastRatio(t[c], t.surface) >= 3, c);
    assert.ok(contrastRatio(t.focus, t.bg) >= 3, "focus on bg");
  });
  test(`${name}: Important gold (R90): filled pill word, shape on every surface, row tint under ink`, () => {
    for (const s of SURFACES) assert.ok(contrastRatio(t["c-imp"], t[s]) >= 3, `c-imp shape on ${s}`);
    assert.ok(contrastRatio(t["on-imp"], t["c-imp"]) >= 4.5, "on-imp on c-imp");
    // Row tint: same sRGB blend as color-mix(in srgb, c-imp 14%, surface).
    for (const s of SURFACES) assert.ok(contrastRatio(t.ink, blend(t[s], t["c-imp"], 0.14)) >= 4.5, `ink on 14% gold tint over ${s}`);
    for (const s of SURFACES) assert.ok(contrastRatio(t["ink-muted"], blend(t[s], t["c-imp"], 0.14)) >= 4.5, `ink-muted on 14% gold tint over ${s}`);
  });
  test(`${name}: Important in use (R91): pill word, tint under links and ticks, dot, progress bar parts`, () => {
    // Tints sit on bg (Home strip, unit lists) and surface (sidebar, focus cards); never over surface-2.
    for (const s of ["bg", "surface"]) {
      const tint = blend(t[s], t["c-imp"], 0.12);
      assert.ok(contrastRatio(t.accent, tint) >= 4.5, `accent link and tick on 12% gold tint over ${s}`);
      assert.ok(contrastRatio(t["ink-muted"], tint) >= 4.5, `ink-muted count on 12% gold tint over ${s}`);
      assert.ok(contrastRatio(t["c-imp"], tint) >= 3, `gold dot on its own tint over ${s}`);
    }
    const card = blend(t.surface, t["c-imp"], 0.08);
    for (const c of ["ink", "ink-muted", "accent"]) assert.ok(contrastRatio(t[c], card) >= 4.5, `${c} on 8% gold card tint`);
    // Two-part bar sits on surface-2 inside an ink-muted border; each part is a 3:1 shape.
    for (const c of ["accent", "c-imp"]) assert.ok(contrastRatio(t[c], t["surface-2"]) >= 3, `${c} bar part on surface-2`);
  });
  test(`${name}: Note callout teal: shape on every surface, tag word in ink on its 12% tint`, () => {
    for (const s of SURFACES) assert.ok(contrastRatio(t["c-note"], t[s]) >= 3, `c-note shape on ${s}`);
    for (const s of SURFACES) assert.ok(contrastRatio(t.ink, blend(t[s], t["c-note"], 0.12)) >= 4.5, `ink on 12% note tint over ${s}`);
  });
  test(`${name}: family and file-type colours are shapes (3:1) on every surface`, () => {
    for (const c of [...FAMILY, ...FILETYPE]) for (const s of SURFACES) assert.ok(contrastRatio(t[c], t[s]) >= 3, `${c} on ${s}`);
  });
  test(`${name}: new hues keep CIEDE2000 >= ${FLOOR[name]} from every fixed colour`, () => {
    for (const c of [...NEW_HUES, ...FILETYPE]) for (const f of FIXED) assert.ok(deltaE2000(t[c], t[f]) >= FLOOR[name], `${c} vs ${f}: ${deltaE2000(t[c], t[f]).toFixed(1)}`);
  });
  test(`${name}: gold, note and the five families are >= 20 apart from each other`, () => {
    for (let i = 0; i < NEW_HUES.length; i++)
      for (let j = i + 1; j < NEW_HUES.length; j++)
        assert.ok(deltaE2000(t[NEW_HUES[i]], t[NEW_HUES[j]]) >= 20, `${NEW_HUES[i]} vs ${NEW_HUES[j]}`);
  });
  test(`${name}: file-type colours reuse four distinct family hues`, () => {
    const reuse = { "ft-pdf": "fam-llm", "ft-slides": "fam-classical", "ft-doc": "fam-apps", "ft-image": "fam-responsible" };
    for (const [k, v] of Object.entries(reuse)) assert.equal(t[k], t[v], k);
    for (let i = 0; i < FILETYPE.length; i++)
      for (let j = i + 1; j < FILETYPE.length; j++) assert.ok(deltaE2000(t[FILETYPE[i]], t[FILETYPE[j]]) >= 20, `${FILETYPE[i]} vs ${FILETYPE[j]}`);
  });
  test(`${name}: core concept colours are distinct`, () => {
    for (let i = 0; i < CORE.length; i++)
      for (let j = i + 1; j < CORE.length; j++)
        assert.ok(deltaE2000(t[CORE[i]], t[CORE[j]]) >= 20, `${CORE[i]} vs ${CORE[j]}`);
  });
}

function block(selector) {
  const start = css.indexOf(selector + " {");
  assert.ok(start >= 0, `block ${selector}`);
  const body = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

test("tokens.css and tokens.js do not drift", () => {
  assert.deepEqual(Object.keys(THEMES.dark).sort(), Object.keys(THEMES.light).sort(), "theme key sets differ");
  const sheets = { dark: block(":root"), light: block('[data-theme="light"]') };
  for (const [name, t] of Object.entries(THEMES)) {
    const hexProps = Object.entries(sheets[name]).filter(([, v]) => /^#[0-9a-f]{3,8}$/i.test(v)).map(([k]) => k);
    const jsKeys = Object.keys(t);
    const missing = hexProps.filter((k) => !jsKeys.includes(k));
    const extra = jsKeys.filter((k) => !hexProps.includes(k));
    assert.deepEqual({ missing, extra }, { missing: [], extra: [] }, `${name}: CSS-only (missing from THEMES) / THEMES-only (extra)`);
    for (const [k, v] of Object.entries(t)) assert.equal(sheets[name][k].toLowerCase(), v.toLowerCase(), `${name} ${k}`);
  }
});

// R86: Matrix per-cell label colour. Same colour maths, grid of mixes over every core concept colour.
import { fillLabel, mixHex, MAX_MIX } from "../../app/src/figures/heat.js";

test("matrix fill label reaches 4.5:1 on the mixed fill for every concept, mix and theme", () => {
  for (const concept of CORE) {
    for (let mix = 0; mix <= 60; mix += 2) {
      const f = fillLabel(concept, mix);
      assert.ok(f.mix <= Math.min(mix, MAX_MIX), `${concept} ${mix}: mix ${f.mix} must not exceed the request or the cap`);
      for (const [name, t] of Object.entries(THEMES)) {
        const fill = mixHex(t["surface-2"], t[concept], f.mix);
        const label = t[f[name]];
        assert.ok(contrastRatio(label, fill) >= 4.5, `${name} ${concept} mix ${mix}->${f.mix}: ${f[name]} on ${fill}`);
      }
    }
  }
});

test("matrix fill label keeps the requested mix when a label already passes, and picks the better token", () => {
  assert.equal(fillLabel("c-w", 0).mix, 0);
  assert.equal(fillLabel("c-w", 20).mix, 20);
  for (const [name, t] of Object.entries(THEMES)) {
    const f = fillLabel("c-v", 30);
    const fill = mixHex(t["surface-2"], t["c-v"], f.mix);
    const other = f[name] === "ink" ? "surface" : "ink";
    assert.ok(contrastRatio(t[f[name]], fill) >= contrastRatio(t[other], fill), name);
  }
});

// R91: the CSS tints must stay at or under the percentage the contrast tests measure.
test("gold tints in the CSS do not exceed 14% (the measured floor)", () => {
  const read = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");
  const shell = read("app/src/shell/shell.css");
  const focus = read("app/src/pages/focus/focus.css");
  const pct = (src, re) => Number(re.exec(src)?.[1]);
  assert.equal(pct(shell, /--imp-tint:\s*color-mix\(in srgb,\s*var\(--c-imp\)\s*(\d+)%,\s*transparent\)/), 12);
  // Focus cards carry no tint (every focus topic is important); any gold mix there must still stay under the floor.
  for (const m of focus.matchAll(/var\(--c-imp\)\s*(\d+)%/g)) assert.ok(Number(m[1]) <= 14, `focus.css gold mix ${m[1]}%`);
});
