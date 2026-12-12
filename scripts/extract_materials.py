#!/usr/bin/env python3
# extract class materials to txt. usage: extract_materials.py <materials_dir> <out_dir>
import argparse
import re
import sys
from pathlib import Path

IMG_EXT = {".jpg", ".jpeg", ".png"}
MIN_CHARS = 20  # below this a pdf page counts as scanned


def pdf_text(path, img_dir):
    import pymupdf  # PyMuPDF

    doc = pymupdf.open(path)
    parts, rendered = [], 0
    for i, page in enumerate(doc, 1):
        text = page.get_text("text", sort=True).strip()
        parts.append(f"=== page {i} ===")
        if text:
            parts.append(text)
        if len(text) < MIN_CHARS:
            img_dir.mkdir(parents=True, exist_ok=True)
            fname = f"{path.name}-p{i}.png"
            page.get_pixmap(dpi=110).save(img_dir / fname)
            parts.append(f"[scanned page rendered to img/{fname}]")
            rendered += 1
        parts.append("")
    return "\n".join(parts), len(doc), rendered, 0


def shape_lines(shape, lines, stats):
    # groups: recurse
    if shape.shape_type is not None and "GROUP" in str(shape.shape_type):
        for sub in shape.shapes:
            shape_lines(sub, lines, stats)
        return
    # pictures (incl. picture placeholders)
    if "PICTURE" in str(shape.shape_type) or (shape.is_placeholder and hasattr(shape, "image")):
        lines.append("[picture]")
        stats["pics"] += 1
        return
    if getattr(shape, "has_table", False) and shape.has_table:
        for row in shape.table.rows:
            lines.append(" | ".join(c.text.strip().replace("\n", " / ") for c in row.cells))
        return
    if getattr(shape, "has_chart", False) and shape.has_chart:
        lines.append("[chart]")
    if shape.has_text_frame:
        for para in shape.text_frame.paragraphs:
            t = "".join(r.text for r in para.runs).strip()
            if t:
                lines.append(t)


def pptx_text(path, _img_dir):
    from pptx import Presentation

    prs = Presentation(path)
    out, pics = [], 0
    for n, slide in enumerate(prs.slides, 1):
        stats = {"pics": 0}
        lines = []
        for shape in slide.shapes:
            shape_lines(shape, lines, stats)
        pics += stats["pics"]
        out.append(f"=== slide {n} ===")
        out.extend(lines)
        if slide.has_notes_slide:
            notes = slide.notes_slide.notes_text_frame
            if notes is not None and notes.text.strip():
                out.append("--- notes ---")
                out.append(notes.text.strip())
        out.append("")
    return "\n".join(out), len(prs.slides), 0, pics


def docx_text(path, _img_dir):
    from docx import Document
    from docx.table import Table
    from docx.text.paragraph import Paragraph

    doc = Document(path)
    out, pics = [], 0
    for child in doc.element.body.iterchildren():
        tag = child.tag.rsplit("}", 1)[-1]
        if tag == "p":
            para = Paragraph(child, doc)
            t = para.text.strip()
            if not t:
                continue
            style = (para.style.name if para.style is not None else "").lower()
            if style == "title":
                out.append("# " + t)
            elif style.startswith("heading"):
                m = re.search(r"(\d+)", style)
                out.append("#" * (int(m.group(1)) if m else 1) + " " + t)
            else:
                out.append(t)
            pics += len(child.findall(".//{*}drawing"))
        elif tag == "tbl":
            for row in Table(child, doc).rows:
                out.append(" | ".join(c.text.strip().replace("\n", " / ") for c in row.cells))
            out.append("")
    return "\n".join(out) + "\n", "-", 0, pics


EXTRACTORS = {".pdf": pdf_text, ".pptx": pptx_text, ".docx": docx_text}


def first_title(text):
    for line in text.splitlines():
        s = line.strip()
        if not s or s.startswith(("===", "---", "[")):
            continue
        if sum(c.isalnum() for c in s) >= 4:
            return s.lstrip("#").strip()[:120]
    return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("materials")
    ap.add_argument("out")
    args = ap.parse_args()

    mat, out = Path(args.materials), Path(args.out)
    img_dir = out / "img"
    out.mkdir(parents=True, exist_ok=True)

    rows, images, failures, skipped = [], [], [], []
    for f in sorted(mat.iterdir()):
        if f.name.startswith(".") or not f.is_file():
            continue
        ext = f.suffix.lower()
        if ext in IMG_EXT:
            images.append((f.name, f.stat().st_size))
            continue
        fn = EXTRACTORS.get(ext)
        if fn is None:
            skipped.append(f.name)
            continue
        try:
            text, count, rendered, pics = fn(f, img_dir)
            (out / (f.name + ".txt")).write_text(text, encoding="utf-8")
            rows.append((f.name, ext[1:], count, len(text), rendered, pics, first_title(text)))
        except Exception as e:  # keep going, report later
            failures.append((f.name, repr(e)))

    lines = [
        "# Raw extraction index",
        "",
        "Generated by `scripts/extract_materials.py`. Text files sit next to this index as `<source filename>.txt`.",
        "",
        "| file | type | pages/slides | chars | rendered page images | pictures marked | first title line |",
        "|---|---|---|---|---|---|---|",
    ]
    for name, typ, count, chars, rendered, pics, title in rows:
        t = title.replace("|", "\\|")
        lines.append(f"| {name} | {typ} | {count} | {chars} | {rendered} | {pics} | {t} |")
    lines += ["", "## Image files (not extracted)", "", "| file | size (KB) |", "|---|---|"]
    for name, size in images:
        lines.append(f"| {name} | {size // 1024} |")
    if skipped:
        lines += ["", "## Skipped (unsupported type)", ""] + [f"- {s}" for s in skipped]
    if failures:
        lines += ["", "## Failures", ""] + [f"- {n}: {e}" for n, e in failures]
    (out / "INDEX.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(f"extracted={len(rows)} images={len(images)} skipped={len(skipped)} failures={len(failures)}")
    for n, e in failures:
        print(f"FAIL {n}: {e}", file=sys.stderr)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
