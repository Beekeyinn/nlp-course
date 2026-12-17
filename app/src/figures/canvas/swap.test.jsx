import { lazy, Suspense } from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FigureBoundary } from "../FigureBoundary.jsx";
import { SwapBoundary } from "./Swap.jsx";
import { dataError } from "./tokens.js";

afterEach(() => vi.restoreAllMocks());

const Boom = ({ error }) => {
  throw error;
};

// React logs every caught render error; the tests assert the outcome, so the noise is muted.
const quiet = () => vi.spyOn(console, "error").mockImplementation(() => {});

describe("SwapBoundary: canvas subtree fails, the parent swaps to its fallback", () => {
  it("renders its children when nothing throws and does not call onError", () => {
    const onError = vi.fn();
    render(
      <SwapBoundary onError={onError}>
        <p>live canvas</p>
      </SwapBoundary>,
    );
    expect(screen.getByText("live canvas")).toBeInTheDocument();
    expect(onError).not.toHaveBeenCalled();
  });

  it("a render error (no WebGL, context create failed) renders nothing and reports it once", () => {
    quiet();
    const onError = vi.fn();
    const err = new Error("WebGL context could not be created");
    const { container } = render(
      <SwapBoundary onError={onError}>
        <Boom error={err} />
      </SwapBoundary>,
    );
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(err);
    expect(container).toBeEmptyDOMElement();
  });

  it("a render error without onError still does not reach the page", () => {
    quiet();
    render(
      <div>
        <p>outside</p>
        <SwapBoundary>
          <Boom error={new Error("no canvas")} />
        </SwapBoundary>
      </div>,
    );
    expect(screen.getByText("outside")).toBeInTheDocument();
  });

  it.each([
    ["a dynamic import failure", new TypeError("Failed to fetch dynamically imported module: /assets/konva.js")],
    ["a Safari import failure", new TypeError("Importing a module script failed.")],
    ["a chunk error", Object.assign(new Error("Loading chunk 12 failed."), { name: "ChunkLoadError" })],
  ])("%s is rethrown, not swallowed, so the figure boundary can offer Reload", (_, err) => {
    quiet();
    const onError = vi.fn();
    render(
      <FigureBoundary label="Loss chart">
        <SwapBoundary onError={onError}>
          <Boom error={err} />
        </SwapBoundary>
      </FigureBoundary>,
    );
    expect(onError).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("The figure could not be drawn.");
    expect(screen.getByRole("button", { name: "Reload the page" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("a rejected lazy import inside the swap surfaces as a Reload offer (the real chunk-load path)", async () => {
    quiet();
    const Missing = lazy(() => Promise.reject(new TypeError("Failed to fetch dynamically imported module: /assets/konva-stage.js")));
    render(
      <FigureBoundary label="Loss chart">
        <SwapBoundary>
          <Suspense fallback={<p>Loading figure…</p>}>
            <Missing />
          </Suspense>
        </SwapBoundary>
      </FigureBoundary>,
    );
    expect(await screen.findByRole("button", { name: "Reload the page" })).toBeInTheDocument();
  });

  it("a non-load error inside the swap is handled by the swap and the figure boundary stays idle", () => {
    quiet();
    render(
      <FigureBoundary label="Loss chart">
        <SwapBoundary onError={() => {}}>
          <Boom error={new Error("context lost")} />
        </SwapBoundary>
      </FigureBoundary>,
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("a data error (bad author token) is rethrown, not swapped: the figure's own error shows and onError is not called", () => {
    quiet();
    const onError = vi.fn();
    render(
      <FigureBoundary label="Loss chart">
        <SwapBoundary onError={onError}>
          <Boom error={dataError("Figure: token --c-nope is missing or empty")} />
        </SwapBoundary>
      </FigureBoundary>,
    );
    expect(onError).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("The figure could not be drawn.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reload the page" })).toBeNull();
  });

  it("a data error has no swap to fall back to: with no boundary above, it reaches the page as a throw", () => {
    quiet();
    expect(() =>
      render(
        <SwapBoundary onError={() => {}}>
          <Boom error={dataError("Figure: bad shape")} />
        </SwapBoundary>,
      ),
    ).toThrow("Figure: bad shape");
  });
});
