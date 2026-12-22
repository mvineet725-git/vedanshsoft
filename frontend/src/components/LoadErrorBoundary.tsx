import { Component, type ReactNode } from "react";

interface Props {
  fallback: ReactNode;
  /** The error is cleared when this changes, e.g. when the visitor goes to another page. */
  resetKey?: string;
  children: ReactNode;
}

/** Shows the fallback instead of a blank page when something inside fails to load or render. */
export default class LoadErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous: Props) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
