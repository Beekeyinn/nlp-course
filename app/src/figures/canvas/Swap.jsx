import { Component } from "react";
import { isLoadFailure } from "../../shell/loadFailure.js";
import { isDataError } from "./tokens.js";

// Catches a throw in the canvas subtree (no WebGL, context create failed) and tells the parent to show its 2D fallback.
// Two kinds are rethrown to the figure's own boundary, never swapped: a chunk load failure (it offers Reload; lazy imports stay
// rejected) and a data error (bad author data would hide behind a plain picture).
export class SwapBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    if (!isLoadFailure(error) && !isDataError(error)) this.props.onError?.(error);
  }

  render() {
    const { error } = this.state;
    if (error && (isLoadFailure(error) || isDataError(error))) throw error;
    return error ? null : this.props.children;
  }
}
