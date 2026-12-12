#!/usr/bin/env python3
# dump picture blobs from pptx decks. usage: extract_pptx_images.py <materials_dir> <out_dir>
import sys
from pathlib import Path

import pymupdf
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from pptx.oxml.ns import qn


def walk(shapes):
    # recurse groups, yield (blob, ext) for every blip-bearing shape
    for sh in shapes:
        if sh.shape_type == MSO_SHAPE_TYPE.GROUP:
            yield from walk(sh.shapes)
            continue
        for blip in sh._element.xpath(".//*[@r:embed]"):
            part = sh.part.related_part(blip.get(qn("r:embed")))
            yield part.blob, Path(str(part.partname)).suffix.lstrip(".").lower()


def main(src, out):
    src, out = Path(src), Path(out)
    for deck in sorted(src.glob("*.pptx")):
        d = out / deck.stem.replace(" ", "_")
        prs = Presentation(deck)
        n_total = 0
        for s, slide in enumerate(prs.slides, 1):
            for n, (blob, ext) in enumerate(walk(slide.shapes), 1):
                d.mkdir(parents=True, exist_ok=True)
                f = d / f"s{s}-{n}.{ext}"
                f.write_bytes(blob)
                if ext == "svg":  # also render png so the Read tool can view it
                    pymupdf.open(stream=blob, filetype="svg")[0].get_pixmap(dpi=150).save(f.with_suffix(".png"))
                n_total += 1
        print(deck.name, n_total)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
