#!/usr/bin/env python3
# slide-images.json -> WebP in app/src/assets/slides/<unit>/. entry: file, page|slide+pictureIndex (1-based), subject, name, crop?, blank?, dpi?
# crop = [l,t,r,b] fractions of page/picture. pictureIndex order = extract_pptx_images.walk.
# also writes sizes.json: "unit/name.webp" -> [w,h] of the written file, so <img> can reserve its box (no layout shift).
import io
import json
import sys
from pathlib import Path

import pymupdf
from PIL import Image, ImageDraw
from pptx import Presentation

from extract_pptx_images import walk

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "class_materials"
OUT = ROOT / "app/src/assets/slides"
MAX_W = 1200
SIZES = OUT / "sizes.json"


def from_pdf(e):
    page = pymupdf.open(SRC / e["file"])[e["page"] - 1]
    l, t, r, b = e.get("crop", (0, 0, 1, 1))
    w, h = page.rect.width, page.rect.height
    clip = pymupdf.Rect(l * w, t * h, r * w, b * h)
    pix = page.get_pixmap(dpi=e.get("dpi", 200), clip=clip)
    return Image.open(io.BytesIO(pix.tobytes("png")))


def from_pptx(e):
    slide = Presentation(SRC / e["file"]).slides[e["slide"] - 1]
    blobs = [blob for blob, _ in walk(slide.shapes)]
    img = Image.open(io.BytesIO(blobs[e["pictureIndex"] - 1]))
    if "crop" in e:
        l, t, r, b = e["crop"]
        w, h = img.size
        img = img.crop((round(l * w), round(t * h), round(r * w), round(b * h)))
    return img


def encode(img, name, blank=()):
    # flatten alpha onto white; cap width
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
        bg = Image.new("RGB", img.size, "white")
        bg.paste(img, mask=img.getchannel("A"))
        img = bg
    img = img.convert("RGB")
    for l, t, r, b in blank:  # white-out stray labels, fractions of final crop
        w, h = img.size
        ImageDraw.Draw(img).rectangle((l * w, t * h, r * w, b * h), fill="white")
    if img.width > MAX_W:
        img = img.resize((MAX_W, round(img.height * MAX_W / img.width)), Image.LANCZOS)
    buf = io.BytesIO()
    try:
        img.save(buf, "WEBP", quality=82, method=6)
    except (OSError, KeyError):  # no webp codec: png fallback
        buf = io.BytesIO()
        img.save(buf, "PNG", optimize=True)
        png = Path(name).with_suffix(".png").name
        # Fallback renames the file; text modules and sizes.json key on the manifest name. Stop, never drift.
        sys.exit(f"webp codec missing: {name} would become {png}. Install webp support in Pillow or rename the manifest entry.")
    return buf.getvalue(), img.size


def check(e):
    # 1-based indices: 0 or negative would silently wrap to the last page/slide/picture.
    for k in ("page", "slide", "pictureIndex"):
        if k in e and (not isinstance(e[k], int) or e[k] < 1):
            sys.exit(f"{e['subject']}/{e['name']}: {k} must be an integer >= 1 (1-based), got {e[k]!r}")


def main():
    entries = json.loads((ROOT / "scripts/slide-images.json").read_text())
    sizes = {}
    for e in entries:
        check(e)
        if not (SRC / e["file"]).is_file():
            sys.exit(f"missing source: class_materials/{e['file']}")
        img = from_pdf(e) if "page" in e else from_pptx(e)
        data, size = encode(img, e["name"], e.get("blank", ()))
        name = e["name"]
        unit = e["subject"].split("-")[0]
        dest = OUT / unit / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        if not dest.exists() or dest.read_bytes() != data:
            dest.write_bytes(data)
        sizes[f"{unit}/{name}"] = list(size)
        print(f"{e['subject']}  {unit}/{name}  {size[0]}x{size[1]}  {len(data) // 1024} KB")
    # sorted keys + trailing newline: same manifest, same bytes
    out = json.dumps(sizes, indent=2, sort_keys=True) + "\n"
    if not SIZES.exists() or SIZES.read_text() != out:
        SIZES.write_text(out)


if __name__ == "__main__":
    main()
