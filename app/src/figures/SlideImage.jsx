import { useEffect, useId, useState } from "react";
import SIZES from "../assets/slides/sizes.json";
import "./slide-image.css";

// Written by scripts/extract_slide_images.py: "u2/cbow.webp" -> [w,h]. Gives <img> its box before decode (no shift).

// Lazy url map. Glob = images stay out of entry chunk. Empty dir = empty map (no crash).
const URLS = import.meta.glob("../assets/slides/**/*.{webp,png,jpg}", { query: "?url", import: "default" });

/** Resolve key "u4/x.webp" to a loader, or undefined when file absent. */
export const slideLoader = (src) => URLS[`../assets/slides/${src}`];

/**
 * One slide image: <figure>, required alt, caption. States: loading, missing/broken (calm note, no throw).
 * item = { src, alt, caption, width?, height? }. Size: item override, else sizes.json. item.source is author metadata: never rendered.
 * "Open full size" link (phones only, CSS): new tab = native image zoom when art text is too small.
 */
export function SlideImage({ item }) {
  const { src, alt, caption } = item;
  const [w, h] = SIZES[src] ?? [];
  const width = item.width ?? w;
  const height = item.height ?? h;
  const capId = useId();
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(() => !slideLoader(src));

  useEffect(() => {
    const load = slideLoader(src);
    if (!load) return setFailed(true);
    let live = true;
    setFailed(false);
    setUrl(null);
    load().then((u) => live && setUrl(u), () => live && setFailed(true));
    return () => { live = false; };
  }, [src]);

  return (
    <figure className="slide-image">
      <div className="slide-image-panel" data-state={failed ? "error" : url ? "ready" : "loading"}>
        {failed ? (
          <p className="slide-image-note" role="note">Image unavailable. The text above still covers the idea.</p>
        ) : url ? (
          <img
            src={url}
            alt={alt}
            width={width}
            height={height}
            decoding="async"
            onError={() => setFailed(true)}
          />
        ) : (
          <span className="slide-image-wait" role="status">Loading image</span>
        )}
      </div>
      <figcaption id={capId}>{caption}</figcaption>
      {url && !failed && (
        // describedby: several links per page share one visible name; the caption tells them apart.
        <a className="slide-image-open" href={url} target="_blank" rel="noopener" aria-describedby={capId}>
          Open full size
        </a>
      )}
    </figure>
  );
}

/** List of images; renders nothing when empty or absent. */
export function SlideImages({ images }) {
  if (!Array.isArray(images) || images.length === 0) return null;
  return (
    <div className="slide-images">
      {images.map((it) => <SlideImage key={it.src} item={it} />)}
    </div>
  );
}
