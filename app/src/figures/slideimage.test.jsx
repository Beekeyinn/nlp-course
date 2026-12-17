import { render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SIZES from "../assets/slides/sizes.json";
import { SlideImage, SlideImages, slideLoader } from "./SlideImage.jsx";

// Pilot file that ships under app/src/assets/slides/ (real loader, real URL).
const PILOT = {
  src: "u4/transformer-block.webp",
  alt: "A stack of blocks, each an attention layer then a feed-forward layer.",
  caption: "One block takes the whole sequence in and passes it on unchanged in shape.",
  source: "SOURCE-MARK.pptx, slide 7",
};
// Second real file (u2/cbow.webp: 900x866 in sizes.json).
const CBOW = {
  src: "u2/cbow.webp",
  alt: "CBOW diagram: four context words feed a summing projection that predicts the centre word.",
  caption: "In CBOW the surrounding words are combined to predict the single word in the middle.",
  source: "Word Embeddings in NLP.pdf, p. 9",
};
const MISSING = { ...PILOT, src: "u4/does-not-exist.webp" };
const FULL_SIZE = { name: "Open full size" };
const tick = () => new Promise((r) => setTimeout(r, 20));

afterEach(() => {
  vi.restoreAllMocks();
  vi.doUnmock("../assets/slides/u4/transformer-block.webp?url");
  vi.resetModules();
});

describe("SlideImages", () => {
  it.each([
    ["undefined", undefined],
    ["an empty list", []],
    ["a non-array", "u4/transformer-block.webp"],
  ])("renders nothing when images is %s", (_name, images) => {
    const { container } = render(<SlideImages images={images} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders one figure per image, in order", () => {
    const { container } = render(<SlideImages images={[PILOT, CBOW]} />);
    const figures = container.querySelectorAll("figure");
    expect(figures).toHaveLength(2);
    expect(figures[0].querySelector("figcaption")).toHaveTextContent(PILOT.caption);
    expect(figures[1].querySelector("figcaption")).toHaveTextContent(CBOW.caption);
  });
});

describe("SlideImage", () => {
  it("shows a loading status first, then an img with the alt text, its sizes.json box and a figcaption with the caption", async () => {
    render(<SlideImage item={PILOT} />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading image");
    const img = await screen.findByRole("img", { name: PILOT.alt });
    expect(img.getAttribute("src")).toContain("transformer-block");
    const [w, h] = SIZES[PILOT.src];
    expect(w).toBeGreaterThan(0);
    expect(h).toBeGreaterThan(0);
    expect(img).toHaveAttribute("width", String(w));
    expect(img).toHaveAttribute("height", String(h));
    const figure = screen.getByRole("figure");
    expect(figure).toContainElement(img);
    expect(figure.querySelector("figcaption")).toHaveTextContent(PILOT.caption);
  });

  it("has no loading attribute (eager, so the box is ready before scroll) and decodes async", async () => {
    render(<SlideImage item={PILOT} />);
    const img = await screen.findByRole("img", { name: PILOT.alt });
    expect(img).not.toHaveAttribute("loading");
    expect(img).toHaveAttribute("decoding", "async");
  });

  it("takes its box from sizes.json for each image, and an item width and height override it", async () => {
    render(<SlideImage item={CBOW} />);
    const img = await screen.findByRole("img", { name: CBOW.alt });
    expect(img).toHaveAttribute("width", "900");
    expect(img).toHaveAttribute("height", "866");
  });

  it("an explicit item width and height win over sizes.json", async () => {
    render(<SlideImage item={{ ...CBOW, width: 300, height: 289 }} />);
    const img = await screen.findByRole("img", { name: CBOW.alt });
    expect(img).toHaveAttribute("width", "300");
    expect(img).toHaveAttribute("height", "289");
  });

  it("never renders the source, in the DOM or its attributes", async () => {
    const { container } = render(<SlideImage item={PILOT} />);
    await screen.findByRole("img");
    expect(container.innerHTML).not.toContain("SOURCE-MARK");
    expect(container.textContent).not.toContain("SOURCE-MARK");
  });

  it("a file that is not in the bundle shows a calm note and still the caption; no img, no full-size link", () => {
    expect(slideLoader(MISSING.src)).toBeUndefined();
    const { container } = render(<SlideImage item={MISSING} />);
    expect(screen.getByRole("note")).toHaveTextContent("Image unavailable");
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("link", FULL_SIZE)).toBeNull();
    expect(container.querySelector("figcaption")).toHaveTextContent(PILOT.caption);
    expect(container.innerHTML).not.toContain("SOURCE-MARK");
  });

  it("a broken image (load error) swaps to the same calm note and drops the full-size link", async () => {
    render(<SlideImage item={PILOT} />);
    fireEvent.error(await screen.findByRole("img"));
    expect(screen.getByRole("note")).toHaveTextContent("Image unavailable");
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("link", FULL_SIZE)).toBeNull();
  });

  it("a loader that rejects shows the same calm note, not a broken image", async () => {
    vi.resetModules();
    vi.doMock("../assets/slides/u4/transformer-block.webp?url", () => {
      throw new Error("chunk failed to load");
    });
    const fresh = await import("./SlideImage.jsx");
    render(<fresh.SlideImage item={PILOT} />);
    expect(await screen.findByRole("note")).toHaveTextContent("Image unavailable");
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("link", FULL_SIZE)).toBeNull();
  });

  it("changing src shows the loading state, then the new image with its own box; the old one is gone", async () => {
    const { rerender } = render(<SlideImage item={PILOT} />);
    await screen.findByRole("img", { name: PILOT.alt });
    rerender(<SlideImage item={CBOW} />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Loading image");
    const img = await screen.findByRole("img", { name: CBOW.alt });
    expect(img.getAttribute("src")).toContain("cbow");
    expect(img).toHaveAttribute("width", "900");
    expect(img).toHaveAttribute("height", "866");
  });

  it("a late load for the previous src never overwrites the current image", async () => {
    const { rerender } = render(<SlideImage item={PILOT} />);
    rerender(<SlideImage item={CBOW} />);
    const img = await screen.findByRole("img", { name: CBOW.alt });
    await tick(); // let superseded loader settle
    const imgs = screen.getAllByRole("img");
    expect(imgs).toHaveLength(1);
    expect(imgs[0]).toBe(img);
    expect(img.getAttribute("src")).toContain("cbow");
  });

  it("unmounting before the loader resolves neither throws nor logs", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount } = render(<SlideImage item={PILOT} />);
    unmount();
    await tick();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("the Open full size link appears only once the image is ready, opens in a new tab and is described by the caption", async () => {
    render(<SlideImage item={PILOT} />);
    expect(screen.queryByRole("link", FULL_SIZE)).toBeNull(); // not while loading
    const img = await screen.findByRole("img", { name: PILOT.alt });
    const link = screen.getByRole("link", FULL_SIZE);
    expect(link).toHaveAttribute("href", img.getAttribute("src"));
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener");
    const figcaption = screen.getByRole("figure").querySelector("figcaption");
    expect(figcaption.id).not.toBe("");
    expect(link).toHaveAttribute("aria-describedby", figcaption.id);
  });
});
