# Slide images

## Purpose

Optional real pictures from the class slides, shown on a subject's Intuition section, so a topic is easier to picture. The pictures are conceptual diagrams only. Every number on the page still comes from `js/core` through `bind()`. The rules are in `DESIGN.md` 6.4, 7.1, 7.3 and R98; this file is the how-to.

Pilot: 7 images on 6 subjects (u2-4-1, u2-4-2 twice, u2-5-2, u3-3-2, u3-3-3, u4-4-1). Units 1 and 5 have none.

## Files

- `scripts/slide-images.json`: manifest, one entry per image.
- `scripts/extract_slide_images.py`: reads the manifest and writes the WebP files. Imports `walk` from `scripts/extract_pptx_images.py`.
- `app/src/assets/slides/<unit>/<name>.webp`: extracted output, committed.
- `app/src/assets/slides/sizes.json`: written by the script. Key `<unit>/<name>.webp`, value `[w, h]` in pixels, sorted keys. Committed.
- `js/units/<unit>/text/<id>.js`: subject text module, with the `images` array.
- `app/src/figures/SlideImage.jsx` and `slide-image.css`: the `SlideImage` and `SlideImages` components.
- `app/src/sections/Intuition.jsx`: places the images between the text and the live figure.
- `tests/content/validate.js` (`validateImages`), run by `validateSubject`, checked in `tests/content/schema.test.js`.

## Schema

Top-level field on the subject text module, optional:

```js
images: [
  { src: "u2/cbow.webp", alt: "...", caption: "...", source: "<file>, p. <n>" },
]
```

- `src`: `<unit>/<name>.webp` (also `.png` or `.jpg`), relative to `app/src/assets/slides/`. Lowercase letters, digits and `-` in the unit folder; lowercase letters, digits, `.`, `_` and `-` in the file name. The check is case-sensitive, so `Transformer.webp` fails. The file must exist, it must have an entry in `sizes.json`, and no `src` may repeat within one subject.
- `alt`: non-empty. Describes what the picture shows, and transcribes the equations and labels embedded in it. No class-material wording (`slide`, `lecture`, `class material`, `sample paper`, `sample exam`) and no number longer than one digit.
- `caption`: non-empty. One line, printed under the picture. Same wording and digit rules as `alt`.
- `source`: non-empty author metadata (file and page). Never rendered. CLAUDE.md forbids visible text that refers to slides or class materials, so the origin lives only here.
- Absent `images` passes. A non-array fails.

Rendering: `SlideImages` lists one `SlideImage` per entry. Each is a `<figure>` with the picture and a `<figcaption>`. Files resolve on demand through `import.meta.glob` (`?url`), so they stay out of the entry chunk. The `<img>` takes `width` and `height` from `sizes.json` (or the item's own values), so its box is reserved before decode, and it has no `loading` attribute. The picture is capped at `min(70vh, 36rem)` in height. Under 40rem an "Open full size" link (new tab) appears once the image is ready, because the text in the art is small on a phone. While a file resolves, "Loading image" shows in a `role="status"` line. A missing or failed file shows "Image unavailable. The text above still covers the idea." in a `role="note"`, and the rest of the section still works.

## Manifest entries

`scripts/slide-images.json` is a JSON array. Fields:

- `file`: name of the source file under `class_materials/`. Required.
- `page`: 1-based page for a pdf. Use with `crop`, `dpi` and `blank`.
- `slide` and `pictureIndex`: 1-based slide and 1-based picture number for a pptx. Picture order is the walk order of `extract_pptx_images.walk`.
- `crop`: `[l, t, r, b]` fractions of the page or picture. Trims margins and labels.
- `blank`: list of `[l, t, r, b]` fraction boxes painted white after cropping, to hide stray labels.
- `dpi`: pdf render resolution. Default 200.
- `subject`: subject id, for example `u2-4-2`. Its first part (`u2`) picks the output folder.
- `name`: output file name, for example `cbow.webp`.

Examples from the manifest:

- pdf page: `{"file": "Word Embeddings in NLP.pdf", "page": 9, "crop": [0.3097, 0.1897, 0.6621, 0.452], "blank": [[0.587, 0.908, 1, 1]], "dpi": 300, "subject": "u2-4-2", "name": "cbow.webp"}`
- pptx picture: `{"file": "LSTM.pptx", "slide": 24, "pictureIndex": 1, "subject": "u3-3-2", "name": "lstm-cell-state.webp"}`

## How to add an image

1. Find the page or picture in `class_materials/` (gitignored, so it exists only on the author's machine). Pick it with the selection rules below.
2. Add an entry to `scripts/slide-images.json`: a pdf entry with `page`, or a pptx entry with `slide` and `pictureIndex`. Add `crop` to trim margins and `blank` for stray labels.
3. From the repo root, run `uv run scripts/extract_slide_images.py`. It prints one line per entry: subject, output path, pixel size and size in KB. It exits with `missing source: class_materials/<file>` when a source is absent. Re-running writes only files whose bytes changed. It also rewrites `app/src/assets/slides/sizes.json` (sorted keys, trailing newline).
4. Commit the new WebP under `app/src/assets/slides/<unit>/` with the change. The output is the only copy the app can use, because `class_materials/` is gitignored.
5. Add the entry to the subject's text module, `js/units/<unit>/text/<id>.js`, as a top-level `images` array. Set `src` to the output path under `app/src/assets/slides/`, and write `alt`, `caption` and `source` (rules above).
6. Run the checks: `yarn test:unit` (the schema test runs `validateImages` on every migrated subject), then `yarn test:vitest`. Before calling the work done, run `yarn test`. Run `yarn test:bundle` only if the entry chunk changed; images should not change it. Open the subject at 375px and 1280px in both themes and look at the picture and its caption.

## Selection rules

- Conceptual diagrams only: an architecture, a process, a picture of how a model moves data. Not a bullet slide, not a table, not a page of text.
- No worked numbers baked in. Every number on the page comes from `js/core`; a picture whose numbers could disagree with `bind()` is skipped.
- No concept colour needed to read it. Q blue, K orange, V green and attention-weight purple keep their meanings (DESIGN 2.2). A picture whose colours clash with them is skipped, or cropped to its neutral part.
- The picture and its caption must stand alone. If the picture only makes sense with the lecture around it, skip it.
- Strip stray page numbers, footers and logos with `crop` or `blank`.

## Pipeline notes

- pdf pages render with pymupdf at `dpi` (default 200), clipped to `crop`.
- pptx gives embedded pictures only (python-pptx). No `soffice` is installed, so a whole pptx slide cannot be rendered. Use a pdf page when the slide is mostly text and shapes.
- Transparent pixels flatten onto white. Width caps at 1200 px, WebP quality 82. If the WebP codec is missing, the script stops with a message and writes no file: a PNG under the same stem would no longer match the manifest name.
- `page`, `slide` and `pictureIndex` must be integers of 1 or more. The script rejects anything else before it reads the source, because a 0 or a negative index would silently pick the last page or picture.
- Dependencies come from `pyproject.toml` (`pymupdf`, `python-pptx`; Pillow comes with python-pptx).

## Rules to keep

- `source` is never rendered. Do not copy its file name into `alt` or `caption`.
- `alt` and `caption` pass `validateImages`. Do not add a number longer than one digit to them.
- The image panel is white in both themes (`slide-image.css`), with `--sp-2` padding. It is the one colour-literal exception to the tokens rule (`DESIGN.md` 2, R98).
- Where a picture draws a different convention from the text, the caption says so (u3-3-3: the other GRU gate convention; u4-4-1: pre-LN, where the text uses the original order).
- Only Intuition shows images. Do not add them to a figure, a formula, a Check option or a sidebar entry.

## Tests that guard it

- `tests/content/validate.js` (`validateImages`) through `tests/content/schema.test.js` and `tests/content/images.test.js`: the field shape, the case-sensitive `src` format, file existence, the `sizes.json` entry, duplicate `src` within a subject, class-material wording and the digit rule.
- `app/src/figures/slideimage.test.jsx` renders `SlideImage` (loading, ready and failed states; the source never reaches the DOM). Its `loading="lazy"` assertion is stale: the component sets no `loading` attribute. Fix that assertion (`DESIGN.md` 11.1).
