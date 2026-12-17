import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Intuition } from "./Intuition.jsx";

const intuition = { text: "Plain words about {{x}}.", figure: "AUTHOR NOTE" };
const values = { x: 3 };
const Fig = ({ values: v }) => <p>FIG {v.x}</p>;
const images = [{ src: "u4/transformer-block.webp", alt: "Alt text.", caption: "Caption text.", source: "SOURCE-MARK" }];

describe("Intuition ordering", () => {
  it("puts the text first, the slide images next, and the live figure last", () => {
    const { container } = render(<Intuition intuition={intuition} values={values} images={images} Figure={Fig} />);
    const text = container.querySelector(".intuition-text");
    const slides = container.querySelector(".slide-images");
    const figure = container.querySelector(".intuition-figure");
    expect(text).toHaveTextContent("Plain words about 3.");
    expect(slides).not.toBeNull();
    expect(figure).toHaveTextContent("FIG 3");
    expect(text.compareDocumentPosition(slides) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(slides.compareDocumentPosition(figure) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("with no images there is no slide markup, and the author figure note never renders", () => {
    const { container } = render(<Intuition intuition={intuition} values={values} Figure={undefined} />);
    expect(container.querySelector(".slide-images")).toBeNull();
    expect(container.querySelector("figure")).toBeNull();
    expect(container.textContent).not.toContain("AUTHOR NOTE");
  });
});
