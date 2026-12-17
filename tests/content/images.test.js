// Optional subject images: validateImages rules (absent is fine; alt, caption, source, src and file, wording, digits).
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mock, test } from "node:test";
import { validateImages, validateSubject } from "./validate.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SLIDES = join(ROOT, "app/src/assets/slides");

const PILOT = {
  src: "u4/transformer-block.webp",
  alt: "A stack of blocks, each an attention layer then a feed-forward layer.",
  caption: "One block takes the whole sequence in and passes it on unchanged in shape.",
  source: "4.2.2.pptx, slide 7",
};
const withImage = (patch) => ({ id: "t-1", images: [{ ...PILOT, ...patch }] });

test("validateImages: absent images are valid", () => {
  assert.deepEqual(validateImages({ id: "t-1" }), []);
});

test("validateImages: a complete pilot image is valid", () => {
  assert.deepEqual(validateImages({ id: "t-1", images: [PILOT] }), []);
});

test("validateImages: an empty list is valid", () => {
  assert.deepEqual(validateImages({ id: "t-1", images: [] }), []);
});

test("validateImages: images that are not an array are rejected", () => {
  assert.deepEqual(validateImages({ id: "t-1", images: "u4/transformer-block.webp" }), ["t-1: images must be an array"]);
  assert.deepEqual(validateImages({ id: "t-1", images: { src: "u4/transformer-block.webp" } }), ["t-1: images must be an array"]);
});

for (const key of ["alt", "caption", "source"]) {
  test(`validateImages: an empty ${key} is rejected`, () => {
    const errs = validateImages(withImage({ [key]: "   " }));
    assert.ok(errs.some((m) => m.includes(`needs a non-empty ${key}`)), JSON.stringify(errs));
  });

  test(`validateImages: a missing ${key} is rejected`, () => {
    const im = { ...PILOT };
    delete im[key];
    const errs = validateImages({ id: "t-1", images: [im] });
    assert.ok(errs.some((m) => m.includes(`needs a non-empty ${key}`)), JSON.stringify(errs));
  });
}

test("validateImages: a src without a folder, or with another extension or capitals, fails the pattern", () => {
  for (const src of ["transformer-block.webp", "u4/transformer-block.gif", "u4/Transformer.webp", "../u4/transformer-block.webp", "u4/a b.webp"]) {
    const errs = validateImages(withImage({ src }));
    assert.ok(errs.some((m) => m.includes('src must look like "u4/name.webp"')), `${src}: ${JSON.stringify(errs)}`);
  }
});

test("validateImages: a well-formed src that is not in app/src/assets/slides/ is reported as missing", () => {
  const errs = validateImages(withImage({ src: "u4/no-such-slide.webp" }));
  assert.ok(errs.some((m) => m.includes("u4/no-such-slide.webp not found under app/src/assets/slides/")), JSON.stringify(errs));
});

test("validateImages: class-material wording in alt or caption is rejected", () => {
  assert.ok(validateImages(withImage({ alt: "Shown on slide 3 of the deck." })).some((m) => m.includes("alt has class-material wording")));
  assert.ok(validateImages(withImage({ caption: "From the lecture notes." })).some((m) => m.includes("caption has class-material wording")));
  assert.ok(validateImages(withImage({ caption: "Sample exam answer." })).some((m) => m.includes("caption has class-material wording")));
});

test("validateImages: source is author metadata, so slide wording there is allowed", () => {
  assert.deepEqual(validateImages(withImage({ source: "LSTM.pptx, slide 24" })), []);
});

test("validateImages: a two-digit number in alt or caption is rejected", () => {
  assert.ok(validateImages(withImage({ caption: "Each block has 12 heads." })).some((m) => m.includes("caption has number(s) longer than one digit: 12")));
  assert.ok(validateImages(withImage({ alt: "Layer 10 of 12." })).some((m) => m.includes("alt has number(s) longer than one digit")));
});

test("validateImages: one-digit numbers in alt or caption are fine", () => {
  assert.deepEqual(validateImages(withImage({ caption: "Two blocks, each with 3 sub-layers." })), []);
});

test("validateSubject runs validateImages, so a bad images field shows up in the subject errors", () => {
  const errs = validateSubject({ id: "t-2", images: "not-a-list" });
  assert.ok(errs.includes("t-2: images must be an array"), JSON.stringify(errs));
});

test("validateImages: the same src twice in one subject is rejected", () => {
  const errs = validateImages({ id: "t-1", images: [PILOT, { ...PILOT, alt: "Another view." }] });
  assert.ok(errs.some((m) => m.includes("images[1] src u4/transformer-block.webp repeats an earlier image")), JSON.stringify(errs));
});

test("validateImages: the same src in two different subjects is fine", () => {
  assert.deepEqual(validateImages({ id: "t-1", images: [PILOT] }), []);
  assert.deepEqual(validateImages({ id: "t-2", images: [PILOT] }), []);
});

// Fake fs via node:test mock; syncBuiltinESMExports refreshes validate.js named imports. Restored in finally.
test("validateImages: a file with no sizes.json entry is rejected", () => {
  const realStat = fs.statSync;
  const realRead = fs.readFileSync;
  const fakeSrc = "u2/not-in-sizes.webp";
  mock.method(fs, "statSync", (p, ...rest) =>
    String(p).endsWith(fakeSrc) ? { isFile: () => true } : realStat(p, ...rest),
  );
  mock.method(fs, "readFileSync", (p, ...rest) =>
    String(p).endsWith("sizes.json") ? JSON.stringify({ "u4/transformer-block.webp": [805, 816] }) : realRead(p, ...rest),
  );
  syncBuiltinESMExports();
  try {
    const errs = validateImages({ id: "t-1", images: [{ ...PILOT, src: fakeSrc }] });
    assert.ok(errs.some((m) => m.includes(`${fakeSrc} has no entry in app/src/assets/slides/sizes.json`)), JSON.stringify(errs));
  } finally {
    mock.restoreAll();
    syncBuiltinESMExports();
  }
});

test("validateImages: an unreadable sizes.json means no entries, so every real file is reported", () => {
  const realRead = fs.readFileSync;
  mock.method(fs, "readFileSync", (p, ...rest) => {
    if (String(p).endsWith("sizes.json")) throw new Error("ENOENT");
    return realRead(p, ...rest);
  });
  syncBuiltinESMExports();
  try {
    const errs = validateImages({ id: "t-1", images: [PILOT] });
    assert.ok(errs.some((m) => m.includes("u4/transformer-block.webp has no entry in app/src/assets/slides/sizes.json")), JSON.stringify(errs));
  } finally {
    mock.restoreAll();
    syncBuiltinESMExports();
  }
});

test("every images src in js/units/*/text/*.js exists on disk, has a sizes.json entry and a manifest entry, and every manifest entry is used", async () => {
  const sizes = JSON.parse(readFileSync(join(SLIDES, "sizes.json"), "utf8"));
  const manifest = JSON.parse(readFileSync(join(ROOT, "scripts/slide-images.json"), "utf8"));
  const units = readdirSync(join(ROOT, "js/units")).filter((d) => /^u\d+$/.test(d));
  const used = [];
  for (const unit of units) {
    const dir = join(ROOT, "js/units", unit, "text");
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".js"))) {
      const mod = await import(pathToFileURL(join(dir, file)).href);
      const id = mod.subject?.id ?? file.replace(/\.js$/, "");
      for (const im of mod.subject?.images ?? []) used.push({ at: `${unit}/text/${file}`, id, src: im.src });
    }
  }
  assert.ok(used.length > 0, "no images found: the scan is broken or the fields moved");

  for (const u of used) {
    const [folder, name] = u.src.split("/");
    assert.equal(folder, `u${u.id.split("-")[0].slice(1)}`, `${u.at}: ${u.src} must sit in the folder of its unit`);
    assert.ok(existsSync(join(SLIDES, u.src)), `${u.at}: ${u.src} is not on disk under app/src/assets/slides/`);
    assert.ok(sizes[u.src], `${u.at}: ${u.src} has no entry in app/src/assets/slides/sizes.json`);
    const entry = manifest.find((e) => e.subject === u.id && e.name === name);
    assert.ok(entry, `${u.at}: ${u.src} has no scripts/slide-images.json entry for subject ${u.id} named ${name}`);
  }

  for (const e of manifest) {
    const src = `u${e.subject.split("-")[0].slice(1)}/${e.name}`;
    assert.ok(
      used.some((u) => u.src === src && u.id === e.subject),
      `scripts/slide-images.json entry ${e.subject} ${e.name} is used by no text module`,
    );
  }
});
