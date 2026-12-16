import { Component } from "react";
import { isLoadFailure, reloadPage } from "../shell/loadFailure.js";

// Heading ids the page owners use: SubjectPage and TopicQuiz.
const headingFor = (id) => document.getElementById(`${id}-h`) ?? document.getElementById(`${id}-quiz-h`);

/** Per-section error boundary: a throw (incl. fill on a missing value) hides only that section's body. "Try again" re-renders it. */
export class SectionBoundary extends Component {
  state = { error: null, trying: false, note: "" };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    // Once per error object: StrictMode/re-renders must not repeat the log.
    if (this.logged !== error) {
      this.logged = error;
      console.error(`Section "${this.props.id}" failed:`, error);
    }
    // Retry threw again: React remounts the error view, so put focus back on the button. Say so.
    if (this.state.trying) {
      this.setState({ trying: false, note: "Tried again. The section still could not be drawn." }, () => this.btn?.focus());
    }
  }

  componentDidUpdate(_prev, prevState) {
    // Retry worked: the button is gone, so focus moves to the section heading.
    if (prevState.error && !this.state.error && this.state.trying) {
      this.setState({ trying: false, note: "" });
      headingFor(this.props.id)?.focus();
    }
  }

  retry = () => this.setState({ error: null, trying: true, note: "" });

  render() {
    const { error, note } = this.state;
    if (!error) return this.props.children;
    return (
      <div role="alert" className="section-error">
        <strong>This section could not be drawn. The rest of the page still works.</strong>{" "}
        <code>{String(error.message ?? "Unknown error")}</code>{" "}
        {/* A rejected React.lazy stays rejected, so Try again cannot recover a load failure: offer Reload. */}
        {isLoadFailure(error) ? (
          <button type="button" className="ctl" onClick={reloadPage}>
            Reload the page
          </button>
        ) : (
          <button type="button" className="ctl" onClick={this.retry} ref={(el) => (this.btn = el)}>
            Try again
          </button>
        )}
        <p role="status" className="sr-only">
          {note}
        </p>
      </div>
    );
  }
}
