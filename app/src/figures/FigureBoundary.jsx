import { Component } from "react";
import { isLoadFailure, reloadPage } from "../shell/loadFailure.js";
import "./figures.css";

/** Error boundary for one figure; resets via "Try again" or a changed resetKey. where = side the explaining text is on. */
export class FigureBoundary extends Component {
  state = { error: null, key: this.props.resetKey, note: "" };

  static getDerivedStateFromError(error) {
    return { error };
  }

  // Runs before render: a new resetKey gives the child a fresh attempt.
  static getDerivedStateFromProps(props, state) {
    return props.resetKey === state.key ? null : { error: null, key: props.resetKey, note: "" };
  }

  componentDidCatch(error) {
    // Once per error object: StrictMode must not repeat the log.
    if (this.logged !== error) {
      this.logged = error;
      console.error(`Figure${this.props.label ? ` "${this.props.label}"` : ""} failed:`, error);
    }
    // Retry threw again: React remounts the fallback, so give focus back to the button.
    if (this.trying) {
      this.trying = false;
      this.setState({ note: "Tried again. The figure still could not be drawn." }, () => this.btn?.focus());
    }
  }

  retry = () => {
    this.trying = true;
    this.setState({ error: null, note: "" });
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="figure-error">
        <p>
          The figure could not be drawn. The text {this.props.where ?? "below"} still explains this step.
        </p>
        {/* A rejected React.lazy stays rejected, so Try again cannot recover a load failure: offer Reload. */}
        {isLoadFailure(this.state.error) ? (
          <button type="button" className="ctl" onClick={reloadPage}>
            Reload the page
          </button>
        ) : (
          <button type="button" className="ctl" onClick={this.retry} ref={(el) => (this.btn = el)}>
            Try again
          </button>
        )}
        <p role="status" className="sr-only">
          {this.state.note}
        </p>
      </div>
    );
  }
}
