// Build assertions on dist/: the entry chunk stays free of xyflow, subject text, bind modules, js/core calculation code, KaTeX, the registry,
// the subject sections and the Exam focus pages, and stays under a size ceiling. Texts, bindings and figures load as dynamic chunks, per subject.
// KaTeX lives in exactly one lazy chunk (R89): the subject and Check pages, which are the only first-paint users, load it with their sections.
// Run `yarn build` first (dist/ is gitignored); `yarn test:bundle` does both, and `yarn test` builds before it runs these.
// Without dist/ this file skips with that message, except when CI is set: there a missing dist/ fails.
// Which source module sits in which chunk comes from test-results/bundle-modules.json, written by the build (vite.config.js).
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { MIGRATED_SUBJECTS } from "../../js/units/migrated.js";
import { ROOT } from "../lib/modules.js";

const DIST = path.join(ROOT, "dist");
const INDEX = path.join(DIST, "index.html");
const REPORT = path.join(ROOT, "test-results", "bundle-modules.json");
const MISSING = !existsSync(INDEX);
const SKIP = MISSING ? "dist/ is missing: run yarn build first (yarn test:bundle builds, then runs this file)" : false;

// Entry chunk ceiling. Measured after the R72 lazy bind change: 677,607 raw / 205,313 gzip (about 662 / 200 kB). Headroom is a few percent: raise it only on purpose.
// After R89 (lazy subject/Check pages with the registry, sections and KaTeX) the entry is about 358 / 113 kB, far under these; they stay as the outer guard and the module-marker tests below are the sharp ones.
const ENTRY_MAX_RAW = 700_000;
const ENTRY_MAX_GZIP = 215_000;

// js/core modules the entry may hold: none (R89: the answer checker moved into the lazy subject chunk with Check). Everything in js/core is calculation code.
const CORE_IN_ENTRY = new Set([]);

test("dist/ exists: CI must build before the bundle guards", { skip: !(MISSING && process.env.CI) }, () => {
  assert.fail("dist/index.html is missing in CI: run yarn build before the bundle tests");
});

// Entry = the module script that index.html loads. Everything else in dist/assets is a dynamic chunk.
function entryFile() {
  const html = readFileSync(INDEX, "utf8");
  const tag = [...html.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]).find((t) => /type="module"/.test(t) && /src=/.test(t));
  const src = tag && /src="([^"]+)"/.exec(tag)?.[1];
  assert.ok(src, "dist/index.html has no module script");
  return path.join(DIST, src);
}

const chunks = () => {
  const dir = path.join(DIST, "assets");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".js"))
    .map((f) => {
      const raw = readFileSync(path.join(dir, f));
      return { name: f, file: path.join(dir, f), body: raw.toString("utf8"), bytes: raw.length, gzip: gzipSync(raw).length };
    });
};

const ALL = MISSING ? [] : chunks();
const ENTRY = MISSING ? null : ALL.find((c) => c.file === entryFile());
const OTHERS = ALL.filter((c) => c !== ENTRY);
const holder = (marker) => OTHERS.filter((c) => c.body.includes(marker));
const isIntuition = (c) => /-intuition-/.test(c.name);
const isSee = (c) => /-see-/.test(c.name);

// Source module -> chunk, from the build's own report. Fails loudly when the report is missing or belongs to another build.
const report = () => {
  assert.ok(existsSync(REPORT), "test-results/bundle-modules.json is missing: run yarn build");
  const { chunks: byFile } = JSON.parse(readFileSync(REPORT, "utf8"));
  const entry = Object.entries(byFile).find(([, c]) => c.isEntry)?.[0];
  assert.equal(path.join(DIST, entry), ENTRY.file, "test-results/bundle-modules.json is from another build than dist/: run yarn build");
  return byFile;
};
const chunkOf = (byFile, mod) => Object.entries(byFile).find(([, c]) => c.modules.includes(mod))?.[0];

// Src check: see file uses Flow if it imports Flow, or a sibling ("./x") that does (<= 2 hops). Rollup inlines
// single-use wrappers (lora-flow, rlhf-flow) into see chunk, so chunk refs Flow chunk legit. Shared wrapper
// (transformer-block) gets own chunk: see chunk then may skip Flow chunk, so sibling-only path is "may".
// Flow.jsx and Network.jsx are the two xyflow wrappers. A see figure that imports either renders xyflow itself.
const FLOW_IMPORT = /^\s*import\s[^;]*from\s+["'][^"']*\/(Flow|Network)(\.jsx)?["']/m;
const SIBLING_IMPORT = /^\s*import\s[^;]*?["'](\.\/[^"']+)["']/gm;
function sourceUsesFlow(file, hops = 2, seen = new Set()) {
  if (seen.has(file) || !existsSync(file)) return false;
  seen.add(file);
  const src = readFileSync(file, "utf8");
  if (FLOW_IMPORT.test(src)) return true;
  if (hops === 0) return false;
  for (const m of src.matchAll(SIBLING_IMPORT)) {
    const base = path.resolve(path.dirname(file), m[1]);
    const next = [base, `${base}.jsx`, `${base}.js`].find((f) => existsSync(f) && statSync(f).isFile());
    if (next && sourceUsesFlow(next, hops - 1, seen)) return true;
  }
  return false;
}
const seeFile = (id) => path.join(ROOT, "app", "src", "figures", id.split("-")[0], `${id}-see.jsx`);
function seeUsesFlow(id) {
  const file = seeFile(id);
  assert.ok(existsSync(file), `missing source ${file}`);
  return sourceUsesFlow(file);
}

const textModule = (id) => `js/units/${id.split("-")[0]}/text/${id}.js`;
const bindModule = (id) => `app/src/subjects/${id}.js`;
const figureModule = (id, kind) => `app/src/figures/${id.split("-")[0]}/${id}-${kind}.jsx`;

// A plain-ASCII sentence fragment from the subject's own text: it survives minifying unchanged, so it finds the text in a chunk.
async function textMarker(id) {
  const { subject } = await import(pathToFileURL(path.join(ROOT, textModule(id))).href);
  const found = [];
  const walk = (v) => {
    if (typeof v === "string") {
      if (/^[A-Za-z0-9 ,.()-]{40,90}$/.test(v)) found.push(v);
    } else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(subject.theory);
  walk(subject.intuition);
  assert.ok(found.length > 0, `${id}: no plain text fragment to use as a marker`);
  return found[0];
}

const FLOW_MARKERS = ["@xyflow", "react-flow"];
// Minifier keeps property names: tickFormat is a d3-scale linear-scale method and appears only in its chunk.
const D3_SCALE_MARKERS = ["tickFormat"];
const KATEX_PARSE_ERROR = "KaTeX parse error";

test("entry chunk: no Flow (@xyflow / react-flow) marker", { skip: SKIP }, () => {
  for (const m of FLOW_MARKERS) assert.ok(!ENTRY.body.includes(m), `entry contains "${m}"`);
});

test("entry chunk: no d3-scale code (a code marker, not a chunk filename)", { skip: SKIP }, () => {
  // The entry lists ./d3-scale-*.js in its preload map; that is a filename, not code, so only code markers count.
  for (const m of D3_SCALE_MARKERS) assert.equal(ENTRY.body.split(m).length - 1, 0, `entry contains d3-scale code "${m}"`);
  assert.equal(holder(D3_SCALE_MARKERS[0]).length, 1, "d3-scale code should live in exactly one dynamic chunk");
});

test("entry chunk: no subject text, bind module, figure or subject calculation code (R72)", { skip: SKIP }, () => {
  const mods = report()[path.relative(DIST, ENTRY.file)].modules;
  const bad = mods.filter(
    (m) =>
      /^js\/units\/u\d+\/text\//.test(m) || // subject text (js/units/focus/text is the focus topics, small and shared)
      /^app\/src\/subjects\/u\d+-\d+-\d+\.js$/.test(m) || // bind modules
      /^app\/src\/figures\/u\d+\/.*-(intuition|see)\.jsx$/.test(m) ||
      (/^js\/core\//.test(m) && !CORE_IN_ENTRY.has(m)), // includes js/core/preprocessing.js, hmm.js, lm.js ...
  );
  assert.deepEqual(bad, [], `entry holds modules that must load with their subject: ${bad.join(", ")}`);
});

// R89: route-level code the first paint does not need. Allowed from these folders: the tiny id/loading helpers the router and sidebar use.
const FOCUS_PAGE_IN_ENTRY = new Set(["app/src/pages/focus/ids.js", "app/src/pages/focus/FocusLoading.jsx"]);
test("entry chunk: no KaTeX, registry, subject sections, subject/Check pages, Exam focus pages or focus data (R89)", { skip: SKIP }, () => {
  const mods = report()[path.relative(DIST, ENTRY.file)].modules;
  const bad = mods.filter(
    (m) =>
      /^node_modules\/katex\//.test(m) ||
      (/^js\/focus\//.test(m) && m !== "js/focus/mockIds.js") || // question bank and live values of the focus pages (mockIds.js: a 3-id list the router reads)
      /^js\/shared\/(katex-config|mathtext-core|answer|compute-labels|fill)\.js$/.test(m) || // maths and answer-checking helpers
      m === "app/src/subjects/registry.js" ||
      /^app\/src\/(sections|math|subject)\//.test(m) ||
      /^app\/src\/pages\/(SubjectView|SubjectEntry|TopicQuiz)\.jsx$/.test(m) ||
      (/^app\/src\/pages\/focus\//.test(m) && !FOCUS_PAGE_IN_ENTRY.has(m)),
  );
  assert.deepEqual(bad, [], `entry holds route-level code that must stay lazy: ${bad.join(", ")}`);
});

test("exactly one KaTeX copy in dist, in a lazy chunk (the npm katex; no vendor copy)", { skip: SKIP }, () => {
  const holders = ALL.filter((c) => c.body.includes(KATEX_PARSE_ERROR));
  assert.equal(holders.length, 1, `KaTeX found in ${holders.length} chunks: ${holders.map((c) => c.name).join(", ") || "none"} (expected 1)`);
  assert.equal(holders[0].body.split(KATEX_PARSE_ERROR).length - 1, 1, "the KaTeX chunk holds more than one copy");
  assert.notEqual(holders[0].name, ENTRY.name, "KaTeX is in the entry chunk (R89 moved it to the lazy subject chunk)");
  for (const c of ALL) assert.ok(!c.body.includes("vendor/katex"), `${c.name} references vendor/katex`);
});

// xyflow is one shared lazy chunk: the unit map (UnitOverview) and the see figures import it. Intuition figures must not.
test("xyflow code is only in non-entry chunks, in one shared chunk the see figures and the unit page import", { skip: SKIP }, () => {
  const flowHolders = OTHERS.filter((c) => FLOW_MARKERS.some((m) => c.body.includes(m)));
  assert.equal(flowHolders.length, 1, `xyflow code should live in one chunk, found ${flowHolders.map((c) => c.name).join(", ") || "none"}`);
  const [flow] = flowHolders;
  for (const c of OTHERS.filter(isIntuition)) {
    assert.ok(!c.body.includes(flow.name), `${c.name} imports the shared Flow chunk ${flow.name}`);
  }
  // Source decides: a see figure importing ../Flow.jsx must import the shared chunk; the others must hold no xyflow code.
  // Two reasons a see chunk may import the shared chunk. (1) It renders xyflow: its source imports Flow.jsx or Network.jsx (direct),
  // or a single-use wrapper that does is inlined into it (sourceUsesFlow). (2) It takes a shared helper that Rollup placed in that
  // chunk: Konva2D takes useWidth from useFit.js, and useFit.js sits in the Flow chunk beside Flow.jsx. Case (2) does not render xyflow,
  // so the test accepts the import only when the source reaches a module the shared chunk holds. Xyflow code itself is checked
  // above (no marker in any see chunk), so a helper import cannot smuggle xyflow into a see chunk.
  const flowSource = new Set(
    (report()[path.relative(DIST, flow.file)]?.modules ?? []).filter((m) => m.startsWith("app/")).map((m) => path.join(ROOT, m)),
  );
  const seeChunks = OTHERS.filter(isSee);
  assert.ok(seeChunks.length > 0, "no see chunks found");
  let withFlow = 0;
  for (const c of seeChunks) {
    const id = /^(u\d+-\d+-\d+)-see-/.exec(c.name)?.[1];
    assert.ok(id, `cannot read the figure id from ${c.name}`);
    const file = seeFile(id);
    const imports = seeUsesFlow(id);
    const direct = FLOW_IMPORT.test(readFileSync(file, "utf8"));
    const hasMarker = FLOW_MARKERS.some((m) => c.body.includes(m));
    assert.ok(!hasMarker, `${c.name} duplicates xyflow code instead of importing ${flow.name}`);
    if (direct) {
      withFlow += 1;
      assert.ok(c.body.includes(flow.name), `${c.name} imports Flow in source but not the shared chunk ${flow.name}`);
    } else if (imports) {
      if (c.body.includes(flow.name)) withFlow += 1; // wrapper inlined or shared: either shape legit
    } else if (c.body.includes(flow.name)) {
      const reached = reachedModules(file);
      assert.ok([...reached].some((f) => flowSource.has(f)), `${c.name} imports the shared chunk ${flow.name} but its source reaches no module that chunk holds`);
      withFlow += 1; // shared helper (see comment above)
    }
  }
  assert.ok(withFlow > 0, "no see figure imports the shared Flow chunk");
});

// Every app module a source file reaches through relative imports, at any depth. Only .js/.jsx files are walked (css is a leaf).
const ANY_RELATIVE_IMPORT = /(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g;
function reachedModules(file, out = new Set()) {
  if (out.has(file) || !/\.jsx?$/.test(file) || !existsSync(file)) return out;
  out.add(file);
  for (const m of readFileSync(file, "utf8").matchAll(ANY_RELATIVE_IMPORT)) {
    const next = resolveRel(file, m[1]);
    if (next) reachedModules(next, out);
  }
  return out;
}

// Helper unit check: real wrapper pairs true; fixtures prove false w/o Flow path, false past 2 hops, true direct.
test("sourceUsesFlow follows sibling wrappers to Flow, and only those", () => {
  assert.equal(seeUsesFlow("u5-1-4"), true, "u5-1-4-see -> lora-flow -> Flow");
  assert.equal(seeUsesFlow("u5-3-2"), true, "u5-3-2-see -> rlhf-flow -> Flow");
  const dir = mkdtempSync(path.join(os.tmpdir(), "seeflow-"));
  const put = (name, text) => {
    writeFileSync(path.join(dir, name), text);
    return path.join(dir, name);
  };
  const files = [
    put("plain-see.jsx", 'import Plain from "./plain.jsx";\nimport { useMemo } from "react";\n'),
    put("plain.jsx", 'import { StageFlow } from "../StageFlow.jsx";\n'),
    put("direct-see.jsx", 'import { boxSize } from "../Flow.jsx";\n'),
    put("deep-see.jsx", 'import A from "./a.jsx";\n'),
    put("a.jsx", 'import B from "./b.jsx";\n'),
    put("b.jsx", 'import C from "./c.jsx";\n'),
    put("c.jsx", 'import { boxSize } from "../Flow.jsx";\n'),
  ];
  try {
    assert.equal(sourceUsesFlow(path.join(dir, "plain-see.jsx")), false, "no Flow path: false (StageFlow is not Flow)");
    assert.equal(sourceUsesFlow(path.join(dir, "direct-see.jsx")), true, "direct import: true");
    assert.equal(sourceUsesFlow(path.join(dir, "deep-see.jsx")), false, "Flow 3 hops away: false");
  } finally {
    files.forEach((f) => unlinkSync(f));
    rmdirSync(dir);
  }
});

test("exactly one KaTeX runtime in dist, shared by every page that renders maths", { skip: SKIP }, () => {
  const copies = ALL.filter((c) => c.body.includes("katex-error"));
  assert.equal(copies.length, 1, `KaTeX runtime found in: ${copies.map((c) => c.name).join(", ") || "no chunk"}`);
  assert.notEqual(copies[0].name, ENTRY.name, "the KaTeX runtime should sit in a lazy chunk, not the entry");
});

// react-router's exports map lists only its development build; vite.config.js aliases the production one for `vite build`.
test("react-router is the production build (no developer error-page text or dev warnings)", { skip: SKIP }, () => {
  for (const c of ALL) assert.ok(!c.body.includes("Hey developer"), `${c.name} carries react-router's development build ("Hey developer" text)`);
  assert.ok(!ENTRY.body.includes("Error handled by React Router default ErrorBoundary"), "entry logs react-router dev warnings");
});

test(`entry chunk stays under ${ENTRY_MAX_RAW} bytes raw and ${ENTRY_MAX_GZIP} gzip`, { skip: SKIP }, () => {
  assert.ok(ENTRY.bytes <= ENTRY_MAX_RAW, `entry is ${ENTRY.bytes} bytes raw (ceiling ${ENTRY_MAX_RAW}): something heavy moved into the entry, or raise the ceiling on purpose`);
  assert.ok(ENTRY.gzip <= ENTRY_MAX_GZIP, `entry is ${ENTRY.gzip} bytes gzip (ceiling ${ENTRY_MAX_GZIP})`);
});

test("report chunk sizes (bytes)", { skip: SKIP }, (t) => {
  t.diagnostic(`entry ${ENTRY.name}: ${ENTRY.bytes} bytes raw, ${ENTRY.gzip} gzip`);
  for (const c of OTHERS) t.diagnostic(`chunk ${c.name}: ${c.bytes} bytes`);
  assert.ok(OTHERS.length >= 3, "expected entry plus at least two dynamic chunks");
});

// dist/ must not be older than the sources it was built from, or these assertions describe a previous build.
// Only what the app imports counts: edits to the old site (js/modules, js/pages, js/ui besides the two shared files) do not make dist/ stale.
function newestMtime(entries) {
  let newest = 0;
  const walk = (p) => {
    const st = statSync(p, { throwIfNoEntry: false });
    if (!st) return;
    if (st.isDirectory()) {
      for (const f of readdirSync(p)) if (f !== "node_modules") walk(path.join(p, f));
    } else if (/\.(jsx?|css|html)$/.test(p) && !/\.test\.jsx?$/.test(p)) newest = Math.max(newest, st.mtimeMs);
  };
  entries.forEach((e) => walk(path.join(ROOT, e)));
  return newest;
}

test("dist/ is not older than the sources the app imports (a stale dist/ describes the previous build)", { skip: SKIP }, () => {
  const newest = newestMtime([
    "app", "js/core", "js/shared", "js/units", "js/curriculum.js", "js/unitMaterials.js", "js/topicMaterials.js", "js/ui/format.js", "js/ui/progress.js", "vite.config.js",
  ]);
  assert.ok(statSync(INDEX).mtimeMs >= newest, "dist/ is older than the app sources: run yarn build (yarn test:bundle builds first)");
});

// Figure libraries (three, Konva, react-konva, motion) load only through lazy inner modules of the figures that draw with them.
// Matched by source path from the build report, not by code markers (the word "Konva" appears in our own text).
// The pilot figures reach all three (Rotate3D in 2.5.1, Konva2D in 3.1.2, motion in 4.2.5), so the guards below check real modules;
// the reach check at the end fails if the app reaches a library the build does not hold.
const FIGURE_LIBS = {
  three: ["node_modules/three/", "node_modules/@react-three/"], // fiber is part of the three stack: it was not matched before
  konva: ["node_modules/konva/", "node_modules/react-konva/"],
  motion: ["node_modules/motion/", "node_modules/motion-dom/", "node_modules/motion-utils/", "node_modules/framer-motion/"],
};
const libOf = (mod) => Object.keys(FIGURE_LIBS).find((lib) => FIGURE_LIBS[lib].some((p) => mod.startsWith(p)));

test("entry chunk: no three, konva, react-konva or motion module (figure libraries stay lazy)", { skip: SKIP }, () => {
  const mods = report()[path.relative(DIST, ENTRY.file)].modules;
  const bad = mods.filter((m) => libOf(m));
  assert.deepEqual(bad, [], `entry holds figure-library modules: ${bad.join(", ")}`);
});

test("figure libraries, where the build includes them, live only in dynamic chunks", { skip: SKIP }, (t) => {
  const byFile = report();
  for (const [file, c] of Object.entries(byFile)) {
    const libs = [...new Set(c.modules.map(libOf).filter(Boolean))];
    if (libs.length === 0) continue;
    t.diagnostic(`${file} holds ${libs.join(", ")}`);
    assert.ok(!c.isEntry, `the entry chunk ${file} holds figure libraries: ${libs.join(", ")}`);
  }
});

// Konva is imported tree-shaken: the core build plus the four shapes KonvaStage draws with, never the full package (its other shapes and filters are the bulk).
const KONVA_SHAPES = new Set(["Circle", "Line", "Rect", "Text"]);
test("KonvaStage imports konva and react-konva by their tree-shaken paths only (source, runs without dist)", () => {
  const src = readFileSync(path.join(ROOT, "app/src/figures/canvas/KonvaStage.jsx"), "utf8");
  const specs = [...src.matchAll(/(?:from|import)\s+["']([^"']+)["']/g)].map((m) => m[1]).filter((s) => /konva/.test(s));
  assert.ok(specs.length > 0, "KonvaStage imports no konva module");
  for (const spec of specs) {
    const shape = /^konva\/lib\/shapes\/(\w+)\.js$/.exec(spec)?.[1];
    const allowed = spec === "konva/lib/Core.js" || spec === "react-konva/lib/ReactKonvaCore" || (shape !== undefined && KONVA_SHAPES.has(shape));
    assert.ok(allowed, `KonvaStage imports "${spec}": only konva/lib/Core.js, the four shapes and react-konva/lib/ReactKonvaCore are allowed`);
  }
});
test("konva in the build: the core and the four shapes only, no full package, filters or other shapes", { skip: SKIP }, () => {
  const bad = [];
  for (const c of Object.values(report())) {
    for (const m of c.modules) {
      const shape = /^node_modules\/konva\/lib\/shapes\/(\w+)\.js$/.exec(m)?.[1];
      if (m.startsWith("node_modules/konva/lib/shapes/") && !KONVA_SHAPES.has(shape)) bad.push(m);
      if (/^node_modules\/konva\/lib\/(filters\/|index)/.test(m)) bad.push(m);
      if (/^node_modules\/react-konva\/lib\/(ReactKonva\.js|index)/.test(m)) bad.push(m);
    }
  }
  assert.deepEqual(bad, [], `full konva or react-konva code in the build: ${bad.join(", ")}`);
});

// Source check, no dist needed: every JSX tag the Konva Shape component draws must have its tree-shaken shape module imported.
// Deleting an import (say Text) while Shape still draws <Text> fails here, not at runtime.
const escapeRe = (x) => x.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
test("KonvaStage's Shape draws only tags whose konva shape module it imports", () => {
  const src = readFileSync(path.join(ROOT, "app/src/figures/canvas/KonvaStage.jsx"), "utf8");
  const start = src.indexOf("function Shape(");
  assert.ok(start >= 0, "KonvaStage.jsx has no function Shape");
  const body = src.slice(start, src.indexOf("\n}\n", start));
  const tags = [...new Set([...body.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]))];
  assert.ok(tags.length > 0, "Shape draws no react-konva tags");
  for (const tag of tags) {
    const spec = `konva/lib/shapes/${tag}.js`;
    assert.ok(new RegExp(`import\\s+["']${escapeRe(spec)}["']`).test(src), `Shape draws <${tag}> but KonvaStage.jsx never imports "${spec}"`);
  }
});

// Reach check: which figure libraries the app's own import graph reaches (from app/src/main.jsx, dynamic imports included).
// A library counts only when a reached module imports it. Until one does, the guards above see no library and pass vacuously.
const APP_ENTRY = path.join(ROOT, "app/src/main.jsx");
const LIB_SPEC = { konva: /^(konva|react-konva)(\/|$)/, three: /^(three|@react-three\/)/, motion: /^motion(\/|$)/ };
const IMPORT_RE = /(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+|[^."'/][^"']*)["']/g;
function resolveRel(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  return [base, `${base}.jsx`, `${base}.js`, path.join(base, "index.jsx"), path.join(base, "index.js")].find((f) => existsSync(f) && statSync(f).isFile());
}
function reachedLibs() {
  const libs = new Set();
  const seen = new Set(); // every app module the walk visits (for the sanity check)
  const queue = [APP_ENTRY];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file) || !/\.(jsx?)$/.test(file) || /\.test\.jsx?$/.test(file)) continue;
    seen.add(file);
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(IMPORT_RE)) {
      const spec = m[1];
      if (spec.startsWith(".")) {
        const next = resolveRel(file, spec);
        if (next) queue.push(next);
      } else {
        for (const [lib, re] of Object.entries(LIB_SPEC)) if (re.test(spec)) libs.add(lib);
      }
    }
  }
  return { libs, seen };
}
const { libs: REACHED, seen: WALKED } = existsSync(APP_ENTRY) ? reachedLibs() : { libs: new Set(), seen: new Set() };
const NO_LIB_REACHED = `no module the app reaches imports ${Object.keys(LIB_SPEC).join(", ")}: the figure-library guards above would check nothing`;
test("the figure libraries the app reaches are present in the build (minimum presence, not vacuous)", { skip: REACHED.size === 0 ? NO_LIB_REACHED : SKIP }, (t) => {
  const byFile = report();
  for (const lib of REACHED) {
    t.diagnostic(`app reaches ${lib}`);
    const present = Object.values(byFile).some((c) => c.modules.some((mod) => libOf(mod) === lib));
    assert.ok(present, `the app reaches ${lib} but the build report holds no ${lib} module: the guards would pass on nothing`);
  }
});
// Sanity for the walk above: if it followed no imports, the library check would skip forever and look like a pass.
test("the reach walk follows the app's own imports from main.jsx into the routes", () => {
  const routes = path.join(ROOT, "app/src/routes.jsx");
  assert.ok(WALKED.has(APP_ENTRY), "the walk did not start at app/src/main.jsx");
  assert.ok(WALKED.has(routes), "the walk did not reach app/src/routes.jsx");
  assert.ok(WALKED.size > 20, `the walk reached only ${WALKED.size} modules`);
});
