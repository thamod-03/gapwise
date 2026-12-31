import { Component, type ReactNode } from 'react';
import { Page } from './Page';

/** Catches failures while drawing the page, such as storage being blocked. */
export class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Page title="Gapwise could not open">
        <p>
          Your saved data could not be read. If you are in a private window, open Gapwise
          in a normal one.
        </p>
        <button type="button" onClick={() => window.location.reload()}>
          Try again
        </button>
      </Page>
    );
  }
}
